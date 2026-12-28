from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db, get_session_factory
from app.core.realtime import stream_tracking
from app.core.security import Principal, get_tracking_claims, require_roles
from app.models import DeliveryPartner, DeliveryRequest
from app.schemas import TrackingLinkResponse, TrackingSnapshot
from app.services.delivery import ACTIVE_STATES, estimated_minutes, estimated_road_distance_km
from app.core.security import create_tracking_token

router = APIRouter(tags=["live tracking"])
service_roles = require_roles("delivery_admin", "bizverse_service")


def active_request(request: DeliveryRequest | None) -> DeliveryRequest:
    if request is None:
        raise HTTPException(status_code=404, detail="Delivery request not found")
    if request.state not in ACTIVE_STATES:
        raise HTTPException(status_code=410, detail="Tracking is unavailable after delivery completion or cancellation")
    return request


@router.post("/requests/{request_id}/tracking-access", response_model=TrackingLinkResponse)
def create_tracking_access(
    request_id: UUID,
    principal: Principal = Depends(service_roles),
    db: Session = Depends(get_db),
) -> TrackingLinkResponse:
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == principal.tenant_id,
    ))
    request = active_request(request)
    token, expires_at = create_tracking_token(principal.tenant_id, request_id)
    return TrackingLinkResponse(token=token, expires_at=expires_at)


@router.get("/tracking/{request_id}", response_model=TrackingSnapshot)
def get_tracking_snapshot(
    request_id: UUID,
    token: str = Query(min_length=20),
    db: Session = Depends(get_db),
) -> TrackingSnapshot:
    claims = get_tracking_claims(token)
    if claims.get("sub") != str(request_id):
        raise HTTPException(status_code=403, detail="Tracking token does not grant access to this delivery")
    try:
        tenant_id = UUID(str(claims["tenant_id"]))
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=401, detail="Tracking token is missing tenant scope") from exc
    request = db.scalar(select(DeliveryRequest).where(
        DeliveryRequest.id == request_id,
        DeliveryRequest.tenant_id == tenant_id,
    ))
    request = active_request(request)
    partner = None
    if request.assigned_partner_id:
        partner = db.scalar(select(DeliveryPartner).where(
            DeliveryPartner.id == request.assigned_partner_id,
            DeliveryPartner.tenant_id == tenant_id,
        ))
    eta = None
    latitude = None
    longitude = None
    last_updated_at = None
    if partner and partner.latitude is not None and partner.longitude is not None and partner.last_seen_at:
        latitude = partner.latitude
        longitude = partner.longitude
        last_updated_at = partner.last_seen_at
        eta = estimated_minutes(estimated_road_distance_km(partner.latitude, partner.longitude, request.dropoff_latitude, request.dropoff_longitude))
    return TrackingSnapshot(
        request_id=request.id,
        state=request.state,
        latitude=latitude,
        longitude=longitude,
        last_updated_at=last_updated_at,
        estimated_arrival_minutes=eta,
    )


@router.websocket("/tracking/{request_id}/ws")
async def tracking_socket(websocket: WebSocket, request_id: UUID, token: str | None = Query(default=None)) -> None:
    try:
        if not token:
            raise HTTPException(status_code=401, detail="Tracking token is required")
        claims = get_tracking_claims(token)
        if claims.get("sub") != str(request_id):
            raise HTTPException(status_code=403, detail="Tracking token does not grant access to this delivery")
        tenant_id = UUID(str(claims["tenant_id"]))
        with get_session_factory()() as db:
            request = db.scalar(select(DeliveryRequest).where(
                DeliveryRequest.id == request_id,
                DeliveryRequest.tenant_id == tenant_id,
            ))
            request = active_request(request)
            partner = None
            if request.assigned_partner_id:
                partner = db.scalar(select(DeliveryPartner).where(
                    DeliveryPartner.id == request.assigned_partner_id,
                    DeliveryPartner.tenant_id == tenant_id,
                ))
            snapshot = {
                "type": "snapshot",
                "request_id": str(request.id),
                "state": request.state,
                "latitude": str(partner.latitude) if partner and partner.latitude is not None else None,
                "longitude": str(partner.longitude) if partner and partner.longitude is not None else None,
                "last_updated_at": partner.last_seen_at.isoformat() if partner and partner.last_seen_at else None,
            }
    except HTTPException as exc:
        await websocket.close(code=4401 if exc.status_code == 401 else 4403, reason=str(exc.detail))
        return
    except RuntimeError:
        await websocket.close(code=1013, reason="Delivery service is not configured")
        return
    except (KeyError, ValueError):
        await websocket.close(code=4401, reason="Invalid tracking token")
        return
    await websocket.accept()
    await websocket.send_json(snapshot)
    await stream_tracking(websocket, str(request_id), float(claims["exp"]))
