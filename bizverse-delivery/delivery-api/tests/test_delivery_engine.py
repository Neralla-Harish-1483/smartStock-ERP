from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy.dialects import postgresql

from app.api.v1.dispatch import candidate_query
from app.core.security import get_principal
from app.main import app
from app.models import DeliveryAssignment, DeliveryRequest
from app.schemas import QuoteRequest
from app.services.delivery import calculate_quote, otp_digest, route_distance_km, transition, verify_code


class DeliveryEngineTests(TestCase):
    def test_quote_separates_customer_tax_business_partner_and_platform(self) -> None:
        rule = SimpleNamespace(
            zone_code="DEFAULT",
            version=3,
            currency="INR",
            base_customer_fee=Decimal("30.00"),
            per_km_customer_fee=Decimal("10.00"),
            per_kg_customer_fee=Decimal("0.00"),
            base_partner_earning=Decimal("20.00"),
            per_km_partner_earning=Decimal("5.00"),
            per_kg_partner_earning=Decimal("0.00"),
            business_contribution=Decimal("2.00"),
            platform_commission_percent=Decimal("10.00"),
            tax_percent=Decimal("5.00"),
        )
        request = QuoteRequest(
            zone_code="DEFAULT",
            pickup_latitude=Decimal("12.0000000"),
            pickup_longitude=Decimal("77.0000000"),
            dropoff_latitude=Decimal("12.0000000"),
            dropoff_longitude=Decimal("77.0000000"),
            package_weight_kg=Decimal("1.00"),
        )
        with patch("app.services.delivery.get_pricing_rule", return_value=rule):
            _, quote = calculate_quote(None, uuid4(), request)
        self.assertEqual(quote.customer_delivery_fee, Decimal("30.00"))
        self.assertEqual(quote.tax_amount, Decimal("1.50"))
        self.assertEqual(quote.business_contribution, Decimal("2.00"))
        self.assertEqual(quote.platform_commission, Decimal("2.00"))
        self.assertEqual(quote.partner_earnings, Decimal("18.00"))
        self.assertEqual(quote.platform_revenue, Decimal("14.00"))

    def test_haversine_distance_is_zero_for_same_point(self) -> None:
        self.assertEqual(
            route_distance_km(Decimal("12.0"), Decimal("77.0"), Decimal("12.0"), Decimal("77.0")),
            Decimal("0.00"),
        )

    def test_state_machine_allows_next_state_and_rejects_skips(self) -> None:
        request = SimpleNamespace(state="DELIVERY_REQUESTED")
        transition(request, "SEARCHING")
        with self.assertRaises(HTTPException) as error:
            transition(request, "DELIVERED")
        self.assertEqual(error.exception.status_code, 409)

    def test_otp_digest_is_request_and_kind_bound(self) -> None:
        request_id = uuid4()
        with patch("app.services.delivery.get_settings", return_value=SimpleNamespace(otp_pepper="x" * 40)):
            request = SimpleNamespace(
                id=request_id,
                pickup_code_hash=otp_digest(request_id, "pickup", "1842"),
                delivery_code_hash=otp_digest(request_id, "delivery", "7316"),
            )
            self.assertTrue(verify_code(request, "pickup", "1842"))
            self.assertFalse(verify_code(request, "pickup", "7316"))
            self.assertFalse(verify_code(SimpleNamespace(**{**request.__dict__, "id": uuid4()}), "pickup", "1842"))

    def test_assignment_has_partial_unique_guard_for_accepted_delivery(self) -> None:
        guard = next(index for index in DeliveryAssignment.__table__.indexes if index.name == "uq_delivery_assignment_active_request")
        self.assertTrue(guard.unique)
        self.assertIn("ACCEPTED", str(guard.dialect_options["postgresql"]["where"]))
        self.assertIn("tenant_id", DeliveryRequest.__table__.columns)

    def test_dispatch_query_uses_tenant_and_postgis_radius_filter(self) -> None:
        request = SimpleNamespace(
            pickup_longitude=Decimal("77.0"),
            pickup_latitude=Decimal("12.0"),
            zone_code="DEFAULT",
            package_weight_kg=Decimal("2.0"),
            required_vehicle_type="SCOOTER",
        )
        statement = candidate_query(request, uuid4(), 5000, datetime.now(timezone.utc))
        sql = str(statement.compile(dialect=postgresql.dialect()))
        self.assertIn("ST_DWithin", sql)
        self.assertIn("tenant_id", sql)
        self.assertIn("last_seen_at", sql)

    def test_http_authentication_requires_bearer_credentials(self) -> None:
        with self.assertRaises(HTTPException) as error:
            get_principal(None)
        self.assertEqual(error.exception.status_code, 401)

    def test_versioned_api_exposes_core_integration_and_tracking_routes(self) -> None:
        paths = app.openapi()["paths"]
        self.assertIn("/api/v1/delivery/requests", paths)
        self.assertIn("/api/v1/delivery/requests/{request_id}/dispatch", paths)
        self.assertIn("/api/v1/delivery/requests/{request_id}/status", paths)
        self.assertIn("/api/v1/delivery/tracking/{request_id}", paths)
        self.assertIn("/api/v1/delivery/admin/overview", paths)
        self.assertIn("/api/v1/delivery/admin/settlements", paths)
        self.assertIn("/api/v1/delivery/partners/me/wallet", paths)

