from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import Principal, require_roles
from app.models import DeliveryPartner, DeliveryRequest, DeliverySettlement, DeliveryWalletTransaction
from app.schemas import SettlementReview, SettlementResponse

router = APIRouter(tags=["delivery administration", "finance and reports"])
admin_roles = require_roles("delivery_admin")


@router.get("/admin/overview")
def get_admin_overview(
    principal: Principal = Depends(admin_roles),
    db: Session = Depends(get_db),
) -> dict:
    tenant = principal.tenant_id
    partner_count = db.scalar(select(func.count()).select_from(DeliveryPartner).where(DeliveryPartner.tenant_id == tenant)) or 0
    online_count = db.scalar(select(func.count()).select_from(DeliveryPartner).where(DeliveryPartner.tenant_id == tenant, DeliveryPartner.is_online.is_(True))) or 0
    pending_verification = db.scalar(select(func.count()).select_from(DeliveryPartner).where(DeliveryPartner.tenant_id == tenant, DeliveryPartner.verification_status.in_(["SUBMITTED", "UNDER_REVIEW"]))) or 0
    active_states = ["ASSIGNED", "TO_PICKUP", "AT_PICKUP", "PICKUP_VERIFIED", "PICKED_UP", "OUT_FOR_DELIVERY", "AT_DROPOFF", "DELIVERY_VERIFIED"]
    active_deliveries = db.scalar(select(func.count()).select_from(DeliveryRequest).where(DeliveryRequest.tenant_id == tenant, DeliveryRequest.state.in_(active_states))) or 0
    pending_assignments = db.scalar(select(func.count()).select_from(DeliveryRequest).where(DeliveryRequest.tenant_id == tenant, DeliveryRequest.state.in_(["DELIVERY_REQUESTED", "SEARCHING", "FAILED"]))) or 0
    completed = db.scalar(select(func.count()).select_from(DeliveryRequest).where(DeliveryRequest.tenant_id == tenant, DeliveryRequest.state == "DELIVERED")) or 0
    failed = db.scalar(select(func.count()).select_from(DeliveryRequest).where(DeliveryRequest.tenant_id == tenant, DeliveryRequest.state == "FAILED")) or 0
    partner_earnings = db.scalar(select(func.coalesce(func.sum(DeliveryWalletTransaction.amount), 0)).where(DeliveryWalletTransaction.tenant_id == tenant, DeliveryWalletTransaction.kind == "EARNING")) or Decimal("0")
    platform_revenue = db.scalar(select(func.coalesce(func.sum(DeliveryRequest.platform_revenue), 0)).where(DeliveryRequest.tenant_id == tenant, DeliveryRequest.state == "DELIVERED")) or Decimal("0")
    settlement_reserved = db.scalar(select(func.coalesce(func.sum(DeliverySettlement.amount), 0)).where(DeliverySettlement.tenant_id == tenant, DeliverySettlement.status.in_(["PENDING", "APPROVED"]))) or Decimal("0")
    settlement_queue = db.scalar(select(func.count()).select_from(DeliverySettlement).where(DeliverySettlement.tenant_id == tenant, DeliverySettlement.status.in_(["PENDING", "APPROVED"]))) or 0
    return {
        "total_partners": partner_count,
        "online_partners": online_count,
        "pending_verifications": pending_verification,
        "active_deliveries": active_deliveries,
        "pending_assignments": pending_assignments,
        "completed_deliveries": completed,
        "failed_deliveries": failed,
        "partner_earnings": partner_earnings,
        "platform_revenue": platform_revenue,
        "reserved_settlements": settlement_reserved,
        "settlement_queue": settlement_queue,
    }


@router.get("/admin/settlements", response_model=list[SettlementResponse])
def list_settlements(
    status: str | None = Query(default=None, pattern="^(PENDING|APPROVED|REJECTED|PAID)$"),
    principal: Principal = Depends(admin_roles),
    db: Session = Depends(get_db),
) -> list[DeliverySettlement]:
    statement = select(DeliverySettlement).where(DeliverySettlement.tenant_id == principal.tenant_id)
    if status:
        statement = statement.where(DeliverySettlement.status == status)
    return list(db.scalars(statement.order_by(DeliverySettlement.requested_at.desc()).limit(500)))


@router.patch("/admin/settlements/{settlement_id}", response_model=SettlementResponse)
def review_settlement(
    settlement_id: UUID,
    body: SettlementReview,
    principal: Principal = Depends(admin_roles),
    db: Session = Depends(get_db),
) -> DeliverySettlement:
    settlement = db.scalar(select(DeliverySettlement).where(
        DeliverySettlement.id == settlement_id,
        DeliverySettlement.tenant_id == principal.tenant_id,
    ).with_for_update())
    if settlement is None:
        raise HTTPException(status_code=404, detail="Settlement request not found")
    now = datetime.now(timezone.utc)
    if body.action == "APPROVE":
        if settlement.status != "PENDING":
            raise HTTPException(status_code=409, detail="Only pending settlements can be approved")
        settlement.status = "APPROVED"
    elif body.action == "REJECT":
        if settlement.status not in {"PENDING", "APPROVED"}:
            raise HTTPException(status_code=409, detail="This settlement can no longer be rejected")
        settlement.status = "REJECTED"
        settlement.rejection_reason = body.reason
    else:
        if settlement.status != "APPROVED":
            raise HTTPException(status_code=409, detail="Approve a settlement before recording payment")
        if not body.payout_reference:
            raise HTTPException(status_code=422, detail="A payout reference is required to mark a settlement paid")
        existing = db.scalar(select(DeliveryWalletTransaction.id).where(
            DeliveryWalletTransaction.tenant_id == settlement.tenant_id,
            DeliveryWalletTransaction.idempotency_key == f"settlement:{settlement.id}",
        ))
        if existing is not None:
            raise HTTPException(status_code=409, detail="Settlement payment was already posted")
        db.add(DeliveryWalletTransaction(
            tenant_id=settlement.tenant_id,
            wallet_id=settlement.wallet_id,
            partner_id=settlement.partner_id,
            settlement_id=settlement.id,
            kind="SETTLEMENT",
            amount=-settlement.amount,
            currency=settlement.currency,
            idempotency_key=f"settlement:{settlement.id}",
            description=f"Settlement paid · {body.payout_reference}",
        ))
        settlement.status = "PAID"
        settlement.payout_reference = body.payout_reference
    settlement.reviewed_at = now
    settlement.reviewed_by = principal.subject
    db.commit()
    db.refresh(settlement)
    return settlement


@router.get("/admin/reports")
def get_admin_reports(
    days: int = Query(default=30, ge=1, le=365),
    principal: Principal = Depends(admin_roles),
    db: Session = Depends(get_db),
) -> dict:
    start = datetime.now(timezone.utc) - timedelta(days=days)
    tenant = principal.tenant_id
    rows = db.execute(select(
        func.date(DeliveryRequest.delivered_at),
        func.count(DeliveryRequest.id),
        func.coalesce(func.sum(DeliveryRequest.customer_delivery_fee), 0),
        func.coalesce(func.sum(DeliveryRequest.partner_earnings), 0),
        func.coalesce(func.sum(DeliveryRequest.platform_revenue), 0),
    ).where(
        DeliveryRequest.tenant_id == tenant,
        DeliveryRequest.state == "DELIVERED",
        DeliveryRequest.delivered_at >= start,
    ).group_by(func.date(DeliveryRequest.delivered_at)).order_by(func.date(DeliveryRequest.delivered_at))).all()
    return {
        "days": days,
        "currency": "INR",
        "daily": [{
            "date": str(day),
            "completed_deliveries": count,
            "customer_fees": fees,
            "partner_earnings": earnings,
            "platform_revenue": revenue,
        } for day, count, fees, earnings, revenue in rows],
    }
