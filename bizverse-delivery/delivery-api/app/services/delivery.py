import hashlib
import hmac
import json
import math
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import DeliveryOutboxEvent, DeliveryPricingRule, DeliveryRequest, DeliveryStatusEvent
from app.schemas import QuoteRequest, QuoteResponse

CENT = Decimal("0.01")
ACTIVE_STATES = {"ASSIGNED", "TO_PICKUP", "AT_PICKUP", "PICKUP_VERIFIED", "PICKED_UP", "OUT_FOR_DELIVERY", "AT_DROPOFF", "DELIVERY_VERIFIED"}

TRANSITIONS: dict[str, set[str]] = {
    "DELIVERY_REQUESTED": {"SEARCHING", "ASSIGNED", "CANCELLED"},
    "SEARCHING": {"ASSIGNED", "CANCELLED", "FAILED"},
    "ASSIGNED": {"TO_PICKUP", "CANCELLED", "FAILED"},
    "TO_PICKUP": {"AT_PICKUP", "CANCELLED", "FAILED"},
    "AT_PICKUP": {"PICKUP_VERIFIED", "FAILED"},
    "PICKUP_VERIFIED": {"PICKED_UP", "FAILED"},
    "PICKED_UP": {"OUT_FOR_DELIVERY", "RETURNING"},
    "OUT_FOR_DELIVERY": {"AT_DROPOFF", "RETURNING", "FAILED"},
    "AT_DROPOFF": {"DELIVERY_VERIFIED", "RETURNING", "FAILED"},
    "DELIVERY_VERIFIED": {"DELIVERED"},
    "RETURNING": {"RETURNED", "FAILED"},
    "FAILED": {"SEARCHING", "ASSIGNED", "CANCELLED"},
}


def money(value: Decimal | float | int) -> Decimal:
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def route_distance_km(lat1: Decimal, lon1: Decimal, lat2: Decimal, lon2: Decimal) -> Decimal:
    earth_radius_km = 6371.0088
    phi1, phi2 = math.radians(float(lat1)), math.radians(float(lat2))
    d_phi = math.radians(float(lat2 - lat1))
    d_lam = math.radians(float(lon2 - lon1))
    haversine = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2) ** 2
    return Decimal(str(earth_radius_km * 2 * math.asin(math.sqrt(haversine)))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def estimated_minutes(distance_km: Decimal) -> int:
    return max(5, math.ceil(float(distance_km) / 18 * 60) + 6)


def estimated_road_distance_km(lat1: Decimal, lon1: Decimal, lat2: Decimal, lon2: Decimal) -> Decimal:
    multiplier = Decimal(str(get_settings().road_distance_multiplier))
    return (route_distance_km(lat1, lon1, lat2, lon2) * multiplier).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def get_pricing_rule(db: Session, tenant_id: UUID, zone_code: str, vehicle_type: str | None) -> DeliveryPricingRule:
    candidates = [vehicle_type, "ANY"] if vehicle_type else ["ANY"]
    rule = db.scalar(
        select(DeliveryPricingRule)
        .where(
            DeliveryPricingRule.tenant_id == tenant_id,
            DeliveryPricingRule.zone_code == zone_code,
            DeliveryPricingRule.vehicle_type.in_(candidates),
            DeliveryPricingRule.active.is_(True),
        )
        .order_by(DeliveryPricingRule.version.desc())
        .limit(1)
    )
    if rule is None:
        raise HTTPException(status_code=409, detail="No active pricing rule is configured for this tenant, zone, and vehicle")
    return rule


def calculate_quote(db: Session, tenant_id: UUID, request: QuoteRequest) -> tuple[DeliveryPricingRule, QuoteResponse]:
    rule = get_pricing_rule(db, tenant_id, request.zone_code, request.vehicle_type)
    distance = estimated_road_distance_km(request.pickup_latitude, request.pickup_longitude, request.dropoff_latitude, request.dropoff_longitude)
    weight = request.package_weight_kg
    fee = money(rule.base_customer_fee + rule.per_km_customer_fee * distance + rule.per_kg_customer_fee * weight)
    tax = money(fee * rule.tax_percent / Decimal("100"))
    gross_earnings = money(rule.base_partner_earning + rule.per_km_partner_earning * distance + rule.per_kg_partner_earning * weight)
    commission = money(gross_earnings * rule.platform_commission_percent / Decimal("100"))
    earnings = money(gross_earnings - commission)
    business = money(rule.business_contribution)
    platform_revenue = money(fee + business - earnings)
    return rule, QuoteResponse(
        zone_code=rule.zone_code,
        pricing_version=rule.version,
        currency=rule.currency,
        estimated_distance_km=distance,
        estimated_duration_minutes=estimated_minutes(distance),
        customer_delivery_fee=fee,
        tax_amount=tax,
        business_contribution=business,
        platform_commission=commission,
        partner_earnings=earnings,
        platform_revenue=platform_revenue,
    )


def otp_digest(request_id: UUID, kind: str, code: str) -> str:
    pepper = get_settings().otp_pepper
    if not pepper:
        raise HTTPException(status_code=503, detail="Delivery verification is not configured")
    message = f"{request_id}:{kind}:{code}".encode("utf-8")
    return hmac.new(pepper.encode("utf-8"), message, hashlib.sha256).hexdigest()


def verify_code(request: DeliveryRequest, kind: str, code: str) -> bool:
    stored = request.pickup_code_hash if kind == "pickup" else request.delivery_code_hash
    return hmac.compare_digest(stored, otp_digest(request.id, kind, code))


def fingerprint(value: object) -> str:
    serialized = json.dumps(value, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")
    return hashlib.sha256(serialized).hexdigest()


def append_status_event(db: Session, request: DeliveryRequest, previous: str | None, actor_id: str, actor_role: str, details: dict | None = None) -> None:
    db.add(DeliveryStatusEvent(
        tenant_id=request.tenant_id,
        request_id=request.id,
        previous_state=previous,
        current_state=request.state,
        actor_id=actor_id,
        actor_role=actor_role,
        details=details or {},
    ))


def append_outbox(db: Session, request: DeliveryRequest, event_type: str) -> None:
    db.add(DeliveryOutboxEvent(
        tenant_id=request.tenant_id,
        request_id=request.id,
        event_type=event_type,
        payload={
            "delivery_request_id": str(request.id),
            "bizverse_order_id": request.external_order_id,
            "delivery_state": request.state,
            "partner_id": str(request.assigned_partner_id) if request.assigned_partner_id else None,
            "occurred_at": datetime.now(timezone.utc).isoformat(),
        },
    ))


def transition(request: DeliveryRequest, next_state: str) -> None:
    allowed = TRANSITIONS.get(request.state, set())
    if next_state not in allowed:
        raise HTTPException(status_code=409, detail=f"Invalid delivery transition: {request.state} -> {next_state}")


def money_snapshot(request: DeliveryRequest) -> dict[str, Decimal | str]:
    return {
        "customer_delivery_fee": request.customer_delivery_fee,
        "tax_amount": request.tax_amount,
        "business_contribution": request.business_contribution,
        "platform_commission": request.platform_commission,
        "partner_earnings": request.partner_earnings,
        "platform_revenue": request.platform_revenue,
        "currency": request.currency,
    }
