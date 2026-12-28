from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.realtime import publish_tracking_sync
from app.core.security import Principal, require_roles
from app.models import DeliveryAssignment, DeliveryOutboxEvent, DeliveryRequest
from app.schemas import AckResponse, CancelRequest, DeliveryRequestCreate, DeliveryRequestResponse, OutboxEventResponse
from app.services.delivery import append_outbox, append_status_event, calculate_quote, fingerprint, otp_digest, transition

router = APIRouter(tags=["delivery requests", "BizVerse integration"])
service_roles = require_roles("delivery_admin", "bizverse_service")


def response_for(request: DeliveryRequest, replay: bool = False) -> DeliveryRequestResponse:
    return DeliveryRequestResponse(
        id=request.id,
        external_order_id=request.external_order_id,
        state=request.state,
        created_at=request.created_at,
        idempotent_replay=replay,
        zone_code=request.zone_code,
        pricing_version=request.zone_price_version,
        currency=request.currency,
        estimated_distance_km=request.estimated_distance_km,
        estimated_duration_minutes=request.estimated_duration_minutes,
        customer_delivery_fee=request.customer_delivery_fee,
        tax_amount=request.tax_amount,
        business_contribution=request.business_contribution,
        platform_commission=request.platform_commission,
        partner_earnings=request.partner_earnings,
        platform_revenue=request.platform_revenue,
    )


@router.post("/requests", status_code=status.HTTP_201_CREATED, response_model=DeliveryRequestResponse)
def create_delivery_request(
    body: DeliveryRequestCreate,
    idempotency_key: str = Header(alias="Idempotency-Key", min_length=8, max_length=160),
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> DeliveryRequestResponse:
    request_fingerprint = fingerprint(body.model_dump(mode="json"))
    existing = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.tenant_id == principal.tenant_id,
        DeliveryRequest.idempotency_key == idempotency_key,
    ))
    if existing is not None:
        if existing.request_fingerprint != request_fingerprint:
            raise HTTPException(status_code=409, detail="Idempotency-Key was already used with a different request body")
        return response_for(existing, replay=True)

    rule, quote = calculate_quote(db, principal.tenant_id, body)
    request_id = uuid4()
    request = DeliveryRequest(
        id=request_id,
        tenant_id=principal.tenant_id,
        idempotency_key=idempotency_key,
        request_fingerprint=request_fingerprint,
        external_order_id=body.external_order_id,
        external_business_id=body.external_business_id,
        external_store_id=body.external_store_id,
        external_customer_id=body.external_customer_id,
        store_display_name=body.store_display_name,
        pickup_address=body.pickup_address,
        dropoff_address=body.dropoff_address,
        dropoff_area=body.dropoff_area,
        zone_code=body.zone_code,
        pickup_latitude=body.pickup_latitude,
        pickup_longitude=body.pickup_longitude,
        dropoff_latitude=body.dropoff_latitude,
        dropoff_longitude=body.dropoff_longitude,
        required_vehicle_type=body.vehicle_type,
        package_count=body.package_count,
        package_weight_kg=body.package_weight_kg,
        package_type=body.package_type,
        payment_mode=body.payment_mode,
        zone_price_version=rule.version,
        estimated_distance_km=quote.estimated_distance_km,
        estimated_duration_minutes=quote.estimated_duration_minutes,
        customer_delivery_fee=quote.customer_delivery_fee,
        business_contribution=quote.business_contribution,
        platform_commission=quote.platform_commission,
        tax_amount=quote.tax_amount,
        partner_earnings=quote.partner_earnings,
        platform_revenue=quote.platform_revenue,
        currency=quote.currency,
        pickup_code_hash=otp_digest(request_id, "pickup", body.pickup_code),
        delivery_code_hash=otp_digest(request_id, "delivery", body.delivery_code),
        scheduled_for=body.scheduled_for,
    )
    db.add(request)
    append_status_event(db, request, None, principal.subject, principal.role, {"source": "bizverse_order_integration"})
    append_outbox(db, request, "delivery.requested")
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = db.scalar(select(DeliveryRequest).where(
            DeliveryRequest.tenant_id == principal.tenant_id,
            DeliveryRequest.idempotency_key == idempotency_key,
        ))
        if existing is None or existing.request_fingerprint != request_fingerprint:
            raise HTTPException(status_code=409, detail="Delivery request conflicts with an existing order or idempotency key")
        return response_for(existing, replay=True)
    db.refresh(request)
    return response_for(request)


@router.get("/requests/{request_id}", response_model=DeliveryRequestResponse)
def get_delivery_request(
    request_id: UUID,
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> DeliveryRequestResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ))
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    return response_for(request)


@router.get("/integrations/orders/{external_order_id}", response_model=DeliveryRequestResponse)
def get_delivery_request_by_order(
    external_order_id: str,
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> DeliveryRequestResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.external_order_id == external_order_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ))
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    return response_for(request)


@router.post("/requests/{request_id}/cancel", response_model=DeliveryRequestResponse)
def cancel_delivery_request(
    request_id: UUID,
    body: CancelRequest,
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> DeliveryRequestResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ).with_for_update())
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    transition(request, "CANCELLED")
    previous = request.state
    request.state = "CANCELLED"
    request.assigned_partner_id = None
    db.execute(update(DeliveryAssignment).where(
        DeliveryAssignment.tenant_id == request.tenant_id,
        DeliveryAssignment.request_id == request.id,
        DeliveryAssignment.status.in_(["OFFERED", "ACCEPTED", "ACTIVE"]),
    ).values(status="CANCELLED", responded_at=datetime.now(timezone.utc)))
    append_status_event(db, request, previous, principal.subject, principal.role, {"reason": body.reason})
    append_outbox(db, request, "delivery.cancelled")
    db.commit()
    publish_tracking_sync(str(request.id), {"type": "status", "request_id": str(request.id), "state": request.state})
    return response_for(request)


@router.get("/integrations/outbox", response_model=list[OutboxEventResponse])
def poll_outbox(
    limit: int = Query(default=100, ge=1, le=500),
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> list[DeliveryOutboxEvent]:
    return list(db.scalars(
        select(DeliveryOutboxEvent)
        .where(DeliveryOutboxEvent.tenant_id == principal.tenant_id, DeliveryOutboxEvent.published_at.is_(None))
        .order_by(DeliveryOutboxEvent.created_at)
        .limit(limit)
    ))


@router.post("/integrations/outbox/{event_id}/ack", response_model=AckResponse)
def acknowledge_outbox_event(
    event_id: UUID,
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> AckResponse:
    event = db.scalar(select(DeliveryOutboxEvent).where(
        DeliveryOutboxEvent.id == event_id,
        DeliveryOutboxEvent.tenant_id == principal.tenant_id,
    ).with_for_update())
    if event is None:
        raise HTTPException(status_code=404, detail="Outbox event not found")
    event.published_at = event.published_at or datetime.now(timezone.utc)
    db.commit()
    return AckResponse(acknowledged=True)
