from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.realtime import publish_tracking_sync
from app.core.security import Principal, require_roles
from app.models import DeliveryAssignment, DeliveryPartner, DeliveryRequest
from app.schemas import DispatchOptions, DispatchResponse, ManualAssignment, PartnerDeliveryResponse
from app.services.delivery import append_outbox, append_status_event, transition
from app.api.v1.partners import partner_delivery_response

router = APIRouter(tags=["dispatch"])
dispatch_roles = require_roles("delivery_admin", "bizverse_service")


def candidate_query(request: DeliveryRequest, tenant_id: UUID, radius_meters: int, now: datetime):
    latitude_delta = func.radians(DeliveryPartner.latitude - float(request.pickup_latitude))
    longitude_delta = func.radians(DeliveryPartner.longitude - float(request.pickup_longitude))
    pickup_latitude_radians = func.radians(float(request.pickup_latitude))
    partner_latitude_radians = func.radians(DeliveryPartner.latitude)
    haversine = (
        func.pow(func.sin(latitude_delta / 2.0), 2)
        + func.cos(pickup_latitude_radians)
        * func.cos(partner_latitude_radians)
        * func.pow(func.sin(longitude_delta / 2.0), 2)
    )
    distance_meters = 2.0 * 6_371_000.0 * func.asin(func.sqrt(func.least(1.0, haversine)))
    active_assignment = select(DeliveryAssignment.id).where(
        DeliveryAssignment.tenant_id == tenant_id,
        DeliveryAssignment.partner_id == DeliveryPartner.id,
        DeliveryAssignment.status.in_(["OFFERED", "ACCEPTED", "ACTIVE"]),
        (DeliveryAssignment.status != "OFFERED") | (DeliveryAssignment.expires_at > now),
    ).exists()
    statement = select(DeliveryPartner).where(
        DeliveryPartner.tenant_id == tenant_id,
        DeliveryPartner.verification_status == "APPROVED",
        DeliveryPartner.is_online.is_(True),
        DeliveryPartner.latitude.is_not(None),
        DeliveryPartner.longitude.is_not(None),
        DeliveryPartner.last_seen_at >= now - timedelta(minutes=5),
        DeliveryPartner.location_accuracy_meters <= get_settings().dispatch_max_location_accuracy_meters,
        DeliveryPartner.zone_code == request.zone_code,
        DeliveryPartner.max_weight_kg >= request.package_weight_kg,
        distance_meters <= radius_meters,
        ~active_assignment,
    ).order_by(distance_meters)
    if request.required_vehicle_type:
        statement = statement.where(DeliveryPartner.vehicle_type == request.required_vehicle_type)
    return statement


@router.post("/requests/{request_id}/dispatch", response_model=DispatchResponse)
def dispatch_request(
    request_id: UUID,
    options: DispatchOptions | None = None,
    principal: Principal = Depends(dispatch_roles),
    db: Session = Depends(get_db),
) -> DispatchResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ).with_for_update())
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    if request.scheduled_for and request.scheduled_for > datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Scheduled delivery is not ready to dispatch")
    if request.state not in {"DELIVERY_REQUESTED", "SEARCHING", "FAILED"}:
        raise HTTPException(status_code=409, detail=f"Delivery cannot be dispatched from state {request.state}")
    if request.assigned_partner_id is not None:
        raise HTTPException(status_code=409, detail="Delivery already has a partner assigned")

    previous = request.state
    if request.state != "SEARCHING":
        transition(request, "SEARCHING")
        request.state = "SEARCHING"
        append_status_event(db, request, previous, principal.subject, principal.role, {"action": "dispatch_started"})
        append_outbox(db, request, "delivery.searching")

    now = datetime.now(timezone.utc)
    radius = options.radius_meters if options and options.radius_meters else get_settings().dispatch_radius_meters
    candidate_statement = candidate_query(request, principal.tenant_id, radius, now)
    eligible_count = db.scalar(select(func.count()).select_from(candidate_statement.order_by(None).subquery())) or 0

    # Order synchronization may retry after the delivery request was created.
    # Keep live offers stable instead of reissuing them and extending their TTL.
    if request.state == "SEARCHING":
        live_offers = db.scalar(select(func.count()).select_from(DeliveryAssignment).where(
            DeliveryAssignment.tenant_id == principal.tenant_id,
            DeliveryAssignment.request_id == request.id,
            DeliveryAssignment.status == "OFFERED",
            DeliveryAssignment.expires_at > now,
        )) or 0
        if live_offers:
            return DispatchResponse(
                request_id=request.id,
                eligible_partners=eligible_count,
                offers_created=live_offers,
                radius_meters=radius,
                status=request.state,
            )

    candidates = list(db.scalars(candidate_statement.limit(100)))
    batch_size = get_settings().dispatch_offer_batch_size
    expires_at = now + timedelta(seconds=get_settings().dispatch_offer_ttl_seconds)
    offers_created = 0
    for partner in candidates[:batch_size]:
        assignment = db.scalar(select(DeliveryAssignment).where(
            DeliveryAssignment.tenant_id == principal.tenant_id,
            DeliveryAssignment.request_id == request.id,
            DeliveryAssignment.partner_id == partner.id,
        ).with_for_update())
        if assignment is None:
            assignment = DeliveryAssignment(
                tenant_id=principal.tenant_id,
                request_id=request.id,
                partner_id=partner.id,
                status="OFFERED",
                expires_at=expires_at,
            )
            db.add(assignment)
        else:
            assignment.status = "OFFERED"
            assignment.offered_at = now
            assignment.expires_at = expires_at
            assignment.responded_at = None
        offers_created += 1
    if offers_created == 0:
        append_outbox(db, request, "delivery.dispatch_unassigned")
    db.commit()
    return DispatchResponse(
        request_id=request.id,
        eligible_partners=eligible_count,
        offers_created=offers_created,
        radius_meters=radius,
        status=request.state,
    )


@router.post("/requests/{request_id}/manual-assignment", response_model=PartnerDeliveryResponse)
def manual_assign(
    request_id: UUID,
    body: ManualAssignment,
    principal: Principal = Depends(require_roles("delivery_admin")),
    db: Session = Depends(get_db),
) -> PartnerDeliveryResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ).with_for_update())
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    if request.state not in {"DELIVERY_REQUESTED", "SEARCHING", "FAILED"} or request.assigned_partner_id is not None:
        raise HTTPException(status_code=409, detail="Delivery cannot be manually assigned in its current state")
    if request.scheduled_for and request.scheduled_for > datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Scheduled delivery is not ready to assign")
    transition(request, "ASSIGNED")
    partner = db.scalar(select(DeliveryPartner).where(
        DeliveryPartner.id == body.partner_id,
        DeliveryPartner.tenant_id == principal.tenant_id,
    ).with_for_update())
    if partner is None:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    if partner.verification_status != "APPROVED" or partner.max_weight_kg < request.package_weight_kg:
        raise HTTPException(status_code=409, detail="Partner is not eligible for this delivery")
    if partner.zone_code != request.zone_code:
        raise HTTPException(status_code=409, detail="Partner is outside the delivery zone")
    if not partner.is_online:
        raise HTTPException(status_code=409, detail="Partner must be online for manual assignment")
    if request.required_vehicle_type and request.required_vehicle_type != partner.vehicle_type:
        raise HTTPException(status_code=409, detail="Partner vehicle does not meet delivery requirements")
    busy = db.scalar(select(DeliveryAssignment.id).where(
        DeliveryAssignment.tenant_id == principal.tenant_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.status.in_(["ACCEPTED", "ACTIVE"]),
    ).limit(1))
    if busy is not None:
        raise HTTPException(status_code=409, detail="Partner already has an active delivery")

    now = datetime.now(timezone.utc)
    assignment = db.scalar(select(DeliveryAssignment).where(
        DeliveryAssignment.tenant_id == principal.tenant_id,
        DeliveryAssignment.request_id == request.id,
        DeliveryAssignment.partner_id == partner.id,
    ).with_for_update())
    if assignment is None:
        assignment = DeliveryAssignment(
            tenant_id=principal.tenant_id,
            request_id=request.id,
            partner_id=partner.id,
            status="ACCEPTED",
            expires_at=now,
            responded_at=now,
        )
        db.add(assignment)
    else:
        assignment.status = "ACCEPTED"
        assignment.responded_at = now
    previous = request.state
    request.state = "ASSIGNED"
    request.assigned_partner_id = partner.id
    db.execute(update(DeliveryAssignment).where(
        DeliveryAssignment.tenant_id == request.tenant_id,
        DeliveryAssignment.request_id == request.id,
        DeliveryAssignment.partner_id != partner.id,
        DeliveryAssignment.status == "OFFERED",
    ).values(status="EXPIRED", responded_at=now))
    db.execute(update(DeliveryAssignment).where(
        DeliveryAssignment.tenant_id == principal.tenant_id,
        DeliveryAssignment.partner_id == partner.id,
        DeliveryAssignment.request_id != request.id,
        DeliveryAssignment.status == "OFFERED",
    ).values(status="EXPIRED", responded_at=now))
    append_status_event(db, request, previous, principal.subject, principal.role, {"action": "manual_assignment", "partner_id": str(partner.id)})
    append_outbox(db, request, "delivery.assigned")
    db.commit()
    publish_tracking_sync(str(request.id), {"type": "status", "request_id": str(request.id), "state": request.state})
    return partner_delivery_response(request)
