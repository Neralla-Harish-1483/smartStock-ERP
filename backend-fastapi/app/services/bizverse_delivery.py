"""Server-side adapter for the independently deployed BizVerse Go API."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal
import hashlib
import hmac
import json
import logging
import os
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from jose import jwt
from fastapi import HTTPException

from app.db_models import TStoreOrders, TStores

logger = logging.getLogger(__name__)


def _settings() -> dict[str, str]:
    return {
        "url": os.getenv("BIZVERSE_GO_DELIVERY_API_URL", "").strip().rstrip("/"),
        "tenant_id": os.getenv("BIZVERSE_GO_DELIVERY_TENANT_ID", "").strip(),
        "secret": os.getenv("BIZVERSE_GO_DELIVERY_JWT_SECRET", "").strip(),
        "issuer": os.getenv("BIZVERSE_GO_DELIVERY_JWT_ISSUER", "bizverse-go-delivery").strip(),
        "zone": os.getenv("BIZVERSE_GO_DELIVERY_ZONE", "DEFAULT").strip() or "DEFAULT",
        "otp_secret": os.getenv("BIZVERSE_GO_DELIVERY_OTP_SECRET", "").strip(),
        "tracking_secret": os.getenv("BIZVERSE_GO_CUSTOMER_TRACKING_SECRET", "").strip(),
    }


def integration_enabled() -> bool:
    config = _settings()
    return bool(config["url"] and config["tenant_id"] and len(config["secret"]) >= 32 and len(config["otp_secret"]) >= 32 and len(config["tracking_secret"]) >= 32)


def _token(config: dict[str, str]) -> str:
    if not integration_enabled():
        raise RuntimeError("BizVerse Go delivery integration is not configured")
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "iss": config["issuer"],
            "sub": "bizverse-fastapi",
            "tenant_id": config["tenant_id"],
            "role": "bizverse_service",
            "iat": now,
            "exp": now + timedelta(minutes=2),
        },
        config["secret"],
        algorithm="HS256",
    )


def _call(method: str, path: str, payload: dict | None = None, idempotency_key: str | None = None) -> dict:
    config = _settings()
    if not integration_enabled():
        raise RuntimeError("BizVerse Go delivery integration is not configured")
    headers = {"Authorization": f"Bearer {_token(config)}", "Accept": "application/json"}
    body = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    if idempotency_key:
        headers["Idempotency-Key"] = idempotency_key
    request = Request(f"{config['url']}/api/v1/delivery{path}", data=body, headers=headers, method=method)
    try:
        with urlopen(request, timeout=5) as response:
            content = response.read()
    except HTTPError as exc:
        exc.close()
        raise RuntimeError(f"Delivery API returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError, OSError) as exc:
        raise RuntimeError(f"Delivery API is unavailable: {exc}") from exc
    return json.loads(content) if content else {}


def _otp(order_number: str, purpose: str) -> str:
    secret = _settings()["otp_secret"].encode("utf-8")
    digest = hmac.new(secret, f"{order_number}:{purpose}".encode("utf-8"), hashlib.sha256).digest()
    return f"{int.from_bytes(digest[:4], 'big') % 1_000_000:06d}"


def customer_tracking_token(order_number: str, store_code: str) -> str:
    config = _settings()
    now = datetime.now(timezone.utc)
    return jwt.encode({
        "iss": "bizverse-fastapi-customer-tracking",
        "sub": order_number,
        "store_code": store_code,
        "iat": now,
        "exp": now + timedelta(hours=24),
    }, config["tracking_secret"], algorithm="HS256")


def validate_customer_tracking_token(token: str, order_number: str, store_code: str) -> bool:
    config = _settings()
    if len(config["tracking_secret"]) < 32:
        return False
    try:
        claims = jwt.decode(
            token,
            config["tracking_secret"],
            algorithms=["HS256"],
            issuer="bizverse-fastapi-customer-tracking",
            options={"require": ["exp", "iss", "sub"]},
        )
    except Exception:
        return False
    return claims.get("sub") == order_number and claims.get("store_code") == store_code


def _delivery_payload(order: TStoreOrders, store: TStores) -> dict:
    if order.delivery_latitude is None or order.delivery_longitude is None:
        raise RuntimeError("A delivery destination location is required")
    try:
        pickup_lat = Decimal(str(store.latitude))
        pickup_lon = Decimal(str(store.longitude))
    except Exception as exc:
        raise RuntimeError("Set valid store latitude and longitude before enabling delivery") from exc
    business_id = store.business_type if store.business_type is not None else store.store_id
    return {
        "external_order_id": order.order_number,
        "external_business_id": str(business_id),
        "external_store_id": str(store.store_id),
        "external_customer_id": str(order.customer_id) if order.customer_id is not None else None,
        "store_display_name": store.display_name or store.store_name,
        "zone_code": _settings()["zone"],
        "pickup_latitude": float(pickup_lat),
        "pickup_longitude": float(pickup_lon),
        "dropoff_latitude": float(order.delivery_latitude),
        "dropoff_longitude": float(order.delivery_longitude),
        "pickup_address": ", ".join(part for part in (store.address_line1, store.area, store.city, store.state, store.pincode) if part),
        "dropoff_address": order.delivery_address,
        "dropoff_area": store.city or _settings()["zone"],
        "pickup_code": _otp(order.order_number, "pickup"),
        "delivery_code": _otp(order.order_number, "delivery"),
        "package_count": 1,
        "package_weight_kg": 1,
        "package_type": "GENERAL",
        "payment_mode": "COD" if order.payment_method == "PAY_ON_DELIVERY" else "PREPAID",
        "scheduled_for": order.scheduled_for.isoformat() if order.scheduled_for else None,
    }


def quote_delivery(store: TStores, latitude: Decimal, longitude: Decimal) -> dict:
    try:
        pickup_lat = Decimal(str(store.latitude))
        pickup_lon = Decimal(str(store.longitude))
    except Exception as exc:
        raise HTTPException(status_code=409, detail="Store pickup coordinates are not configured") from exc
    try:
        return _call("POST", "/quotes", {
            "zone_code": _settings()["zone"],
            "pickup_latitude": float(pickup_lat),
            "pickup_longitude": float(pickup_lon),
            "dropoff_latitude": float(latitude),
            "dropoff_longitude": float(longitude),
            "package_weight_kg": 1,
        })
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Delivery pricing is unavailable right now") from exc


def sync_delivery_order(order: TStoreOrders, store: TStores) -> dict:
    """Create or idempotently recover a delivery request for a BizVerse order."""
    if order.fulfillment_type != "DELIVERY":
        raise HTTPException(status_code=409, detail="Only delivery orders can be synchronized")
    try:
        response = _call("POST", "/requests", _delivery_payload(order, store), f"bizverse-order:{order.order_number}")
    except RuntimeError as exc:
        logger.warning("Delivery synchronization failed for order %s: %s", order.order_number, exc)
        try:
            response = _call("GET", f"/integrations/orders/{quote(order.order_number, safe='')}")
        except RuntimeError:
            raise HTTPException(status_code=503, detail="Delivery service is unavailable; retry synchronization from the store order.") from exc
    order.delivery_request_id = str(response["id"])
    order.delivery_state = response.get("state", "DELIVERY_REQUESTED")

    dispatch = {"status": order.delivery_state, "offers_created": 0, "eligible_partners": 0, "dispatch_status": "PENDING"}
    scheduled_for = order.scheduled_for
    if scheduled_for is not None and scheduled_for.tzinfo is None:
        scheduled_for = scheduled_for.replace(tzinfo=timezone.utc)
    if scheduled_for is None or scheduled_for <= datetime.now(timezone.utc):
        if order.delivery_state in {"DELIVERY_REQUESTED", "SEARCHING", "FAILED"}:
            try:
                dispatch = _call("POST", f"/requests/{quote(order.delivery_request_id, safe='')}/dispatch", {})
                dispatch["dispatch_status"] = "OFFERED" if dispatch.get("offers_created", 0) else "NO_PARTNER_AVAILABLE"
            except RuntimeError as exc:
                # The order and delivery request are already committed. Leave it
                # retryable from store order operations instead of losing checkout.
                logger.warning("Dispatch start failed for order %s: %s", order.order_number, exc)
    else:
        dispatch["dispatch_status"] = "SCHEDULED"

    if dispatch.get("status"):
        order.delivery_state = dispatch["status"]
    # The delivery API owns the authoritative quote. Reconcile the legacy store fee atomically.
    quoted_fee = Decimal(str(response.get("customer_delivery_fee", order.delivery_fee or 0)))
    order.total_amount = Decimal(str(order.total_amount or 0)) + quoted_fee - Decimal(str(order.delivery_fee or 0))
    order.delivery_fee = quoted_fee
    order.delivery_provider = "BIZVERSE_GO"
    return {
        "request_id": order.delivery_request_id,
        "state": order.delivery_state,
        "offers_created": dispatch.get("offers_created", 0),
        "eligible_partners": dispatch.get("eligible_partners", 0),
        "dispatch_status": dispatch.get("dispatch_status", "PENDING"),
        "customer_delivery_fee": float(quoted_fee),
        "estimated_distance_km": response.get("estimated_distance_km"),
        "estimated_duration_minutes": response.get("estimated_duration_minutes"),
        "delivery_code": _otp(order.order_number, "delivery"),
        "delivery_tracking_token": customer_tracking_token(order.order_number, store.store_code),
    }


def customer_tracking(order: TStoreOrders) -> dict:
    if not order.delivery_request_id:
        return {"available": False, "state": order.delivery_state or "NOT_CONNECTED"}
    try:
        delivery = _call("GET", f"/requests/{order.delivery_request_id}")
        code = _otp(order.order_number, "delivery")
        if delivery.get("state") in {"DELIVERED", "CANCELLED", "FAILED", "RETURNED"}:
            return {"available": True, "request_id": order.delivery_request_id, "state": delivery.get("state"), "delivery_code": code}
        access = _call("POST", f"/requests/{order.delivery_request_id}/tracking-access")
        snapshot = _call("GET", f"/tracking/{order.delivery_request_id}?token={quote(access['token'], safe='')}")
        return {"available": True, "delivery_code": code, **snapshot}
    except (RuntimeError, KeyError) as exc:
        logger.warning("Customer tracking unavailable for order %s: %s", order.order_number, exc)
        return {"available": False, "state": order.delivery_state or "UNAVAILABLE"}


def refresh_delivery_status(order: TStoreOrders) -> dict:
    if not order.delivery_request_id:
        return {"state": order.delivery_state or "NOT_CONNECTED"}
    try:
        delivery = _call("GET", f"/requests/{order.delivery_request_id}")
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Delivery service is unavailable") from exc
    order.delivery_state = delivery.get("state", order.delivery_state)
    return {
        "request_id": order.delivery_request_id,
        "state": order.delivery_state,
        "estimated_distance_km": delivery.get("estimated_distance_km"),
        "estimated_duration_minutes": delivery.get("estimated_duration_minutes"),
        "partner_earnings": delivery.get("partner_earnings"),
    }


def cancel_delivery(order: TStoreOrders, reason: str = "BizVerse order cancelled") -> bool:
    if not order.delivery_request_id:
        return True
    try:
        _call("POST", f"/requests/{order.delivery_request_id}/cancel", {"reason": reason})
        order.delivery_state = "CANCELLED"
        return True
    except RuntimeError as exc:
        logger.error("Could not cancel delivery for BizVerse order %s: %s", order.order_number, exc)
        order.delivery_state = "CANCEL_SYNC_PENDING"
        return False

