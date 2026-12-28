from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.realtime import publish_tracking_sync
from app.core.security import Principal, require_roles
from app.models import DeliveryAssignment, DeliveryPartner, DeliveryRequest, DeliverySettlement
from app.schemas import AvailabilityResponse, LocationUpdate, OfferResponse, PartnerCreate, PartnerDeliveryResponse, PartnerResponse, PartnerAvailabilityUpdate, PartnerVerificationUpdate, SettlementCreate, SettlementResponse, StatusTransition
from app.services.delivery import append_outbox, append_status_event, route_distance_km, transition, verify_code
from app.services.finance import ensure_wallet, earning_period, record_delivery_earning, request_settlement, wallet_snapshot

router = APIRouter(tags=["delivery partners", "delivery lifecycle"])


def partner_for(db: Session, principal: Principal, lock: bool = False) -> DeliveryPartner:
    try:
        partner_id = UUID(principal.subject)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Partner token subject must be the partner UUID") from exc
    statement = select(DeliveryPartner).where(
        DeliveryPartner.id == partner_id,
        DeliveryPartner.tenant_id == principal.tenant_id,
    )
    if lock:
        statement = statement.with_for_update()
    partner = db.scalar(statement)
    if partner is None:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    return partner


def delivery_for_partner(db: Session, request_id: UUID, partner: DeliveryPartner, lock: bool = False) -> DeliveryRequest:
    statement = select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == partner.tenant_id,
        DeliveryRequest.assigned_partner_id == partner.id,
    )
    if lock:
        statement = statement.with_for_update()
    request = db.scalar(statement)
    if request is None:
        raise HTTPException(status_code=404, detail="Assigned delivery not found")
    return request


def partner_delivery_response(request: DeliveryRequest) -> PartnerDeliveryResponse:
    return PartnerDeliveryResponse(
        id=request.id,
        external_order_id=request.external_order_id,
        store_display_name=request.store_display_name,
        pickup_address=request.pickup_address,
        dropoff_address=request.dropoff_address,
        dropoff_area=request.dropoff_area,
        state=request.state,
        package_count=request.package_count,
        package_weight_kg=request.package_weight_kg,
        package_type=request.package_type,
        payment_mode=request.payment_mode,
        partner_earnings=request.partner_earnings,
        currency=request.currency,
    )


@router.post("/partners", status_code=status.HTTP_201_CREATED, response_model=PartnerResponse)
def create_partner(
    body: PartnerCreate,
    principal: Principal = Depends(require_roles("delivery_admin", "bizverse_service")),
    db: Session = Depends(get_db),
) -> DeliveryPartner:
    partner = DeliveryPartner(tenant_id=principal.tenant_id, **body.model_dump())
    db.add(partner)
    try:
        db.flush()
        ensure_wallet(db, partner)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Partner already exists for this tenant") from exc
    db.refresh(partner)
    return partner


@router.get("/partners", response_model=list[PartnerResponse])
def list_partners(
    verification_status: str | None = Query(default=None, max_length=32),
    principal: Principal = Depends(require_roles("delivery_admin")),
    db: Session = Depends(get_db),
) -> list[DeliveryPartner]:
    statement = select(DeliveryPartner).where(DeliveryPartner.tenant_id == principal.tenant_id)
    if verification_status:
        statement = statement.where(DeliveryPartner.verification_status == verification_status.upper())
    return list(db.scalars(statement.order_by(DeliveryPartner.created_at.desc()).limit(500)))


@router.patch("/partners/{partner_id}/verification", response_model=PartnerResponse)
def review_partner(
    partner_id: UUID,
    body: PartnerVerificationUpdate,
    principal: Principal = Depends(require_roles("delivery_admin")),
    db: Session = Depends(get_db),
) -> DeliveryPartner:
    partner = db.scalar(select(DeliveryPartner).where(
        DeliveryPartner.id == partner_id,
        DeliveryPartner.tenant_id == principal.tenant_id,
    ).with_for_update())
    if partner is None:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    partner.verification_status = body.verification_status
    if body.verification_status in {"REJECTED", "SUSPENDED"}:
        partner.is_online = False
        partner.latitude = None
        partner.longitude = None
        partner.location_accuracy_meters = None
        partner.last_seen_at = None
    db.commit()
    db.refresh(partner)
    return partner


@router.put("/partners/me/availability", response_model=AvailabilityResponse)
def update_availability(
    body: PartnerAvailabilityUpdate,
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> AvailabilityResponse:
    partner = partner_for(db, principal, lock=True)
    if body.is_online and partner.verification_status != "APPROVED":
        raise HTTPException(status_code=409, detail="Partner account must be approved before going online")
    active = db.scalar(select(DeliveryAssignment.id).where(
        DeliveryAssignment.tenant_id == partner.tenant_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.status.in_(["ACCEPTED", "ACTIVE"]),
    ).limit(1))
    if not body.is_online and active is not None:
        raise HTTPException(status_code=409, detail="Complete or hand off the active delivery before going offline")
    partner.is_online = body.is_online
    changed_at = datetime.now(timezone.utc)
    if not body.is_online:
        partner.latitude = None
        partner.longitude = None
        partner.location_accuracy_meters = None
        partner.last_seen_at = None
    db.commit()
    return AvailabilityResponse(partner_id=partner.id, is_online=partner.is_online, changed_at=changed_at)


@router.post("/partners/me/location", status_code=status.HTTP_202_ACCEPTED)
def update_location(
    body: LocationUpdate,
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    partner = partner_for(db, principal, lock=True)
    if not partner.is_online:
        raise HTTPException(status_code=409, detail="Location updates are accepted only while the partner is online")
    now = datetime.now(timezone.utc)
    if body.recorded_at > now + timedelta(minutes=1) or body.recorded_at < now - timedelta(minutes=2):
        raise HTTPException(status_code=422, detail="Location timestamp is outside the accepted freshness window")
    if partner.last_seen_at is not None and body.recorded_at <= partner.last_seen_at:
        return {"status": "ignored_out_of_order", "recorded_at": body.recorded_at.isoformat()}
    partner.latitude = body.latitude
    partner.longitude = body.longitude
    partner.location_accuracy_meters = body.accuracy_meters
    partner.last_seen_at = body.recorded_at
    active_requests = list(db.scalars(select(DeliveryRequest).where(
        DeliveryRequest.tenant_id == partner.tenant_id,
        DeliveryRequest.assigned_partner_id == partner.id,
        DeliveryRequest.state.in_(["ASSIGNED", "TO_PICKUP", "AT_PICKUP", "PICKUP_VERIFIED", "PICKED_UP", "OUT_FOR_DELIVERY", "AT_DROPOFF", "DELIVERY_VERIFIED"]),
    )))
    db.commit()
    for request in active_requests:
        publish_tracking_sync(str(request.id), {
            "type": "location",
            "request_id": str(request.id),
            "state": request.state,
            "latitude": str(body.latitude),
            "longitude": str(body.longitude),
            "last_updated_at": body.recorded_at.isoformat(),
        })
    return {"status": "accepted", "recorded_at": body.recorded_at.isoformat()}


@router.get("/partners/me/offers", response_model=list[OfferResponse])
def get_offers(
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> list[OfferResponse]:
    partner = partner_for(db, principal)
    now = datetime.now(timezone.utc)
    rows = db.execute(
        select(DeliveryAssignment, DeliveryRequest)
        .join(DeliveryRequest, DeliveryRequest.id == DeliveryAssignment.request_id)
        .where(
            DeliveryAssignment.tenant_id == partner.tenant_id,
            DeliveryAssignment.partner_id == partner.id,
            DeliveryAssignment.status == "OFFERED",
            DeliveryAssignment.expires_at > now,
            DeliveryRequest.tenant_id == partner.tenant_id,
            DeliveryRequest.state == "SEARCHING",
        )
        .order_by(DeliveryAssignment.expires_at)
    ).all()
    offers = []
    for assignment, request in rows:
        pickup_distance = Decimal("0")
        if partner.latitude is not None and partner.longitude is not None:
            pickup_distance = route_distance_km(partner.latitude, partner.longitude, request.pickup_latitude, request.pickup_longitude)
        offers.append(OfferResponse(
            assignment_id=assignment.id,
            request_id=request.id,
            store_display_name=request.store_display_name,
            pickup_latitude=request.pickup_latitude,
            pickup_longitude=request.pickup_longitude,
            approximate_dropoff_area=request.dropoff_area,
            pickup_distance_km=pickup_distance,
            delivery_distance_km=request.estimated_distance_km,
            estimated_duration_minutes=request.estimated_duration_minutes,
            estimated_partner_earnings=request.partner_earnings,
            currency=request.currency,
            package_type=request.package_type,
            package_count=request.package_count,
            payment_mode=request.payment_mode,
            expires_at=assignment.expires_at,
        ))
    return offers


@router.post("/offers/{assignment_id}/accept", response_model=PartnerDeliveryResponse)
def accept_offer(
    assignment_id: UUID,
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> PartnerDeliveryResponse:
    partner = partner_for(db, principal)
    unlocked_assignment = db.scalar(select(DeliveryAssignment).where(
        DeliveryAssignment.id == assignment_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.tenant_id == partner.tenant_id,
    ))
    if unlocked_assignment is None:
        raise HTTPException(status_code=404, detail="Delivery offer not found")
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == unlocked_assignment.request_id,
        DeliveryRequest.tenant_id == partner.tenant_id,
    ).with_for_update())
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    partner = partner_for(db, principal, lock=True)
    assignment = db.scalar(select(DeliveryAssignment).where(
        DeliveryAssignment.id == assignment_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.tenant_id == partner.tenant_id,
    ).with_for_update())
    if assignment is None:
        raise HTTPException(status_code=404, detail="Delivery offer not found")
    if assignment.status == "ACCEPTED" and request.assigned_partner_id == partner.id:
        return partner_delivery_response(request)
    if assignment.status != "OFFERED" or assignment.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="This offer has expired or is no longer available")
    if request.state != "SEARCHING" or request.assigned_partner_id is not None:
        raise HTTPException(status_code=409, detail="Another partner has already accepted this delivery")
    if not partner.is_online or partner.verification_status != "APPROVED":
        raise HTTPException(status_code=409, detail="Partner is no longer eligible to accept this delivery")
    if partner.zone_code != request.zone_code or partner.max_weight_kg < request.package_weight_kg:
        raise HTTPException(status_code=409, detail="Partner no longer meets this delivery's zone or package requirements")
    if request.required_vehicle_type and partner.vehicle_type != request.required_vehicle_type:
        raise HTTPException(status_code=409, detail="Partner vehicle no longer meets this delivery's requirements")
    if partner.last_seen_at is None or partner.last_seen_at < datetime.now(timezone.utc) - timedelta(minutes=5):
        raise HTTPException(status_code=409, detail="Partner location is no longer fresh enough for this offer")
    busy = db.scalar(select(DeliveryAssignment.id).where(
        DeliveryAssignment.tenant_id == partner.tenant_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.id != assignment.id,
        DeliveryAssignment.status.in_(["ACCEPTED", "ACTIVE"]),
    ).limit(1))
    if busy is not None:
        raise HTTPException(status_code=409, detail="Partner already has an active delivery")
    assignment.status = "ACCEPTED"
    assignment.responded_at = datetime.now(timezone.utc)
    request.assigned_partner_id = partner.id
    previous = request.state
    request.state = "ASSIGNED"
    db.execute(update(DeliveryAssignment).where(
        DeliveryAssignment.request_id == request.id,
        DeliveryAssignment.tenant_id == request.tenant_id,
        DeliveryAssignment.id != assignment.id,
        DeliveryAssignment.status == "OFFERED",
    ).values(status="EXPIRED", responded_at=datetime.now(timezone.utc)))
    append_status_event(db, request, previous, principal.subject, principal.role, {"assignment_id": str(assignment.id)})
    append_outbox(db, request, "delivery.assigned")
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Another partner accepted this delivery first") from exc
    publish_tracking_sync(str(request.id), {"type": "status", "request_id": str(request.id), "state": request.state})
    return partner_delivery_response(request)


@router.post("/offers/{assignment_id}/reject", status_code=status.HTTP_204_NO_CONTENT)
def reject_offer(
    assignment_id: UUID,
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> None:
    partner = partner_for(db, principal)
    assignment = db.scalar(select(DeliveryAssignment).where(
        DeliveryAssignment.id == assignment_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.tenant_id == partner.tenant_id,
        DeliveryAssignment.status == "OFFERED",
    ).with_for_update())
    if assignment is None:
        raise HTTPException(status_code=404, detail="Available delivery offer not found")
    assignment.status = "REJECTED"
    assignment.responded_at = datetime.now(timezone.utc)
    db.commit()


@router.get("/partners/me/delivery", response_model=PartnerDeliveryResponse)
def get_active_delivery(
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> PartnerDeliveryResponse:
    partner = partner_for(db, principal)
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.tenant_id == partner.tenant_id,
        DeliveryRequest.assigned_partner_id == partner.id,
        DeliveryRequest.state.in_(["ASSIGNED", "TO_PICKUP", "AT_PICKUP", "PICKUP_VERIFIED", "PICKED_UP", "OUT_FOR_DELIVERY", "AT_DROPOFF", "DELIVERY_VERIFIED"]),
    ).order_by(DeliveryRequest.created_at.desc()).limit(1))
    if request is None:
        raise HTTPException(status_code=404, detail="No active delivery is assigned")
    return partner_delivery_response(request)


@router.post("/requests/{request_id}/status", response_model=PartnerDeliveryResponse)
def update_delivery_status(
    request_id: UUID,
    body: StatusTransition,
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> PartnerDeliveryResponse:
    partner = partner_for(db, principal)
    request = delivery_for_partner(db, request_id, partner, lock=True)
    transition(request, body.state)
    if body.state == "PICKUP_VERIFIED":
        if not body.verification_code or not verify_code(request, "pickup", body.verification_code):
            raise HTTPException(status_code=400, detail="Pickup verification code is invalid")
    if body.state == "DELIVERY_VERIFIED":
        if not body.verification_code or not verify_code(request, "delivery", body.verification_code):
            raise HTTPException(status_code=400, detail="Delivery verification code is invalid")
    previous = request.state
    request.state = body.state
    if body.state == "DELIVERED":
        request.delivered_at = datetime.now(timezone.utc)
        assignment = db.scalar(select(DeliveryAssignment).where(
            DeliveryAssignment.request_id == request.id,
            DeliveryAssignment.partner_id == partner.id,
            DeliveryAssignment.status == "ACCEPTED",
        ).with_for_update())
        if assignment:
            assignment.status = "COMPLETED"
            assignment.responded_at = request.delivered_at
    elif body.state == "FAILED":
        assignment = db.scalar(select(DeliveryAssignment).where(
            DeliveryAssignment.request_id == request.id,
            DeliveryAssignment.partner_id == partner.id,
            DeliveryAssignment.status == "ACCEPTED",
        ).with_for_update())
        if assignment:
            assignment.status = "FAILED"
            assignment.responded_at = datetime.now(timezone.utc)
        request.assigned_partner_id = None
    elif body.state == "RETURNED":
        assignment = db.scalar(select(DeliveryAssignment).where(
            DeliveryAssignment.request_id == request.id,
            DeliveryAssignment.partner_id == partner.id,
            DeliveryAssignment.status == "ACCEPTED",
        ).with_for_update())
        if assignment:
            assignment.status = "RETURNED"
            assignment.responded_at = datetime.now(timezone.utc)
    append_status_event(db, request, previous, principal.subject, principal.role, {"note": body.note} if body.note else None)
    append_outbox(db, request, f"delivery.{body.state.lower()}")
    if body.state == "DELIVERED":
        record_delivery_earning(db, request)
    db.commit()
    publish_tracking_sync(str(request.id), {"type": "status", "request_id": str(request.id), "state": request.state})
    return partner_delivery_response(request)


@router.get("/partners/me/wallet")
def get_partner_wallet(
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
):
    partner = partner_for(db, principal, lock=True)
    result = wallet_snapshot(db, partner)
    db.commit()
    return result


@router.get("/partners/me/earnings")
def get_partner_earnings(
    days: int = Query(default=7, ge=1, le=365),
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
):
    partner = partner_for(db, principal)
    return earning_period(db, partner, days)


@router.post("/partners/me/settlements", response_model=SettlementResponse, status_code=status.HTTP_201_CREATED)
def create_partner_settlement(
    body: SettlementCreate,
    idempotency_key: str = Header(alias="Idempotency-Key", min_length=8, max_length=160),
    principal: Principal = Depends(require_roles("delivery_partner")),
    db: Session = Depends(get_db),
) -> DeliverySettlement:
    partner = partner_for(db, principal, lock=True)
    settlement = request_settlement(db, partner, body.amount, idempotency_key)
    db.commit()
    db.refresh(settlement)
    return settlement
