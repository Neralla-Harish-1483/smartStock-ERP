import os
import unittest
from decimal import Decimal
from unittest.mock import patch

from jose import jwt

from app.databasemodels import general as _general_models
from app.databasemodels import manufacturer as _manufacturer_models
from app.db_models import TStoreOrders, TStores
from app.services.bizverse_delivery import (
    _otp,
    _token,
    customer_tracking_token,
    sync_delivery_order,
    validate_customer_tracking_token,
)


class BizVerseDeliveryAdapterTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {
            "BIZVERSE_GO_DELIVERY_API_URL": "https://delivery.example.test",
            "BIZVERSE_GO_DELIVERY_TENANT_ID": "00000000-0000-0000-0000-000000000001",
            "BIZVERSE_GO_DELIVERY_JWT_SECRET": "d" * 40,
            "BIZVERSE_GO_DELIVERY_JWT_ISSUER": "bizverse-go-delivery",
            "BIZVERSE_GO_DELIVERY_ZONE": "DEFAULT",
            "BIZVERSE_GO_DELIVERY_OTP_SECRET": "o" * 40,
            "BIZVERSE_GO_CUSTOMER_TRACKING_SECRET": "t" * 40,
        })
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_service_token_is_tenant_scoped_and_uses_bizverse_role(self):
        token = _token({
            "url": "https://delivery.example.test",
            "tenant_id": "00000000-0000-0000-0000-000000000001",
            "secret": "d" * 40,
            "issuer": "bizverse-go-delivery",
            "zone": "DEFAULT",
            "otp_secret": "o" * 40,
        })
        claims = jwt.decode(token, "d" * 40, algorithms=["HS256"], issuer="bizverse-go-delivery")
        self.assertEqual(claims["role"], "bizverse_service")
        self.assertEqual(claims["tenant_id"], "00000000-0000-0000-0000-000000000001")

    def test_delivery_sync_uses_stable_codes_and_idempotency_key(self):
        order = TStoreOrders(
            order_number="STR-ORDER-7",
            fulfillment_type="DELIVERY",
            delivery_address="12 Main Street",
            delivery_latitude=Decimal("12.9716000"),
            delivery_longitude=Decimal("77.5946000"),
            delivery_fee=Decimal("40.00"),
            total_amount=Decimal("140.00"),
            payment_method="PAY_ON_DELIVERY",
            customer_id=9,
        )
        store = TStores(
            store_id=3,
            business_type=18,
            latitude="12.9700",
            longitude="77.5900",
            address_line1="4 Market Road",
            city="Bengaluru",
            store_name="Market",
        )
        api_response = {
            "id": "00000000-0000-0000-0000-000000000010",
            "state": "DELIVERY_REQUESTED",
            "customer_delivery_fee": "52.50",
            "estimated_distance_km": "2.10",
            "estimated_duration_minutes": 17,
        }
        with patch("app.services.bizverse_delivery._call", return_value=api_response) as call:
            result = sync_delivery_order(order, store)
        self.assertEqual(call.call_args.args[1], "/requests")
        self.assertEqual(call.call_args.args[3], "bizverse-order:STR-ORDER-7")
        self.assertEqual(call.call_args.args[2]["payment_mode"], "COD")
        self.assertEqual(order.delivery_request_id, api_response["id"])
        self.assertEqual(order.delivery_fee, Decimal("52.50"))
        self.assertEqual(order.total_amount, Decimal("152.50"))
        self.assertEqual(result["delivery_code"], _otp(order.order_number, "delivery"))

    def test_delivery_otp_is_order_and_purpose_bound(self):
        self.assertEqual(_otp("ORDER-1", "pickup"), _otp("ORDER-1", "pickup"))
        self.assertNotEqual(_otp("ORDER-1", "pickup"), _otp("ORDER-1", "delivery"))
        self.assertNotEqual(_otp("ORDER-1", "delivery"), _otp("ORDER-2", "delivery"))

    def test_guest_tracking_link_is_scoped_to_order_and_store(self):
        token = customer_tracking_token("ORDER-1", "STORE-1")
        self.assertTrue(validate_customer_tracking_token(token, "ORDER-1", "STORE-1"))
        self.assertFalse(validate_customer_tracking_token(token, "ORDER-2", "STORE-1"))
        self.assertFalse(validate_customer_tracking_token(token, "ORDER-1", "STORE-2"))


if __name__ == "__main__":
    unittest.main()
