from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import DeliveryPartner, DeliveryRequest, DeliverySettlement, DeliveryWallet, DeliveryWalletTransaction


def ensure_wallet(db: Session, partner: DeliveryPartner) -> DeliveryWallet:
    wallet = db.scalar(select(DeliveryWallet).where(
        DeliveryWallet.tenant_id == partner.tenant_id,
        DeliveryWallet.partner_id == partner.id,
    ).with_for_update())
    if wallet is None:
        wallet = DeliveryWallet(tenant_id=partner.tenant_id, partner_id=partner.id, currency="INR")
        db.add(wallet)
        db.flush()
    return wallet


def record_delivery_earning(db: Session, request: DeliveryRequest) -> None:
    if request.assigned_partner_id is None or request.state != "DELIVERED":
        return
    key = f"earning:{request.id}"
    existing = db.scalar(select(DeliveryWalletTransaction.id).where(
        DeliveryWalletTransaction.tenant_id == request.tenant_id,
        DeliveryWalletTransaction.idempotency_key == key,
    ))
    if existing is not None:
        return
    partner = db.scalar(select(DeliveryPartner).where(
        DeliveryPartner.id == request.assigned_partner_id,
        DeliveryPartner.tenant_id == request.tenant_id,
    ).with_for_update())
    if partner is None:
        raise HTTPException(status_code=409, detail="Assigned delivery partner was not found for earnings")
    wallet = ensure_wallet(db, partner)
    db.add(DeliveryWalletTransaction(
        tenant_id=request.tenant_id,
        wallet_id=wallet.id,
        partner_id=partner.id,
        request_id=request.id,
        kind="EARNING",
        amount=request.partner_earnings,
        currency=request.currency,
        idempotency_key=key,
        description=f"Completed delivery {request.external_order_id}",
    ))


def wallet_snapshot(db: Session, partner: DeliveryPartner) -> dict:
    wallet = ensure_wallet(db, partner)
    transactions = list(db.scalars(select(DeliveryWalletTransaction).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.wallet_id == wallet.id,
    ).order_by(DeliveryWalletTransaction.created_at.desc()).limit(100)))
    settlements = list(db.scalars(select(DeliverySettlement).where(
        DeliverySettlement.tenant_id == partner.tenant_id,
        DeliverySettlement.wallet_id == wallet.id,
    ).order_by(DeliverySettlement.requested_at.desc()).limit(100)))
    reserved = db.scalar(select(func.coalesce(func.sum(DeliverySettlement.amount), 0)).where(
        DeliverySettlement.tenant_id == partner.tenant_id,
        DeliverySettlement.wallet_id == wallet.id,
        DeliverySettlement.status.in_(["PENDING", "APPROVED"]),
    )) or Decimal("0")
    balance = db.scalar(select(func.coalesce(func.sum(DeliveryWalletTransaction.amount), 0)).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.wallet_id == wallet.id,
    )) or Decimal("0")
    return {
        "partner_id": partner.id,
        "currency": wallet.currency,
        "balance": balance,
        "reserved": reserved,
        "available": balance - reserved,
        "transactions": transactions,
        "settlements": settlements,
    }


def earning_period(db: Session, partner: DeliveryPartner, days: int) -> dict:
    start = datetime.now(timezone.utc) - timedelta(days=days)
    transactions = list(db.scalars(select(DeliveryWalletTransaction).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.partner_id == partner.id,
        DeliveryWalletTransaction.kind == "EARNING",
        DeliveryWalletTransaction.created_at >= start,
    ).order_by(DeliveryWalletTransaction.created_at.desc()).limit(500)))
    total = db.scalar(select(func.coalesce(func.sum(DeliveryWalletTransaction.amount), 0)).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.partner_id == partner.id,
        DeliveryWalletTransaction.kind == "EARNING",
        DeliveryWalletTransaction.created_at >= start,
    )) or Decimal("0")
    count = db.scalar(select(func.count()).select_from(DeliveryWalletTransaction).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.partner_id == partner.id,
        DeliveryWalletTransaction.kind == "EARNING",
        DeliveryWalletTransaction.created_at >= start,
    )) or 0
    return {"days": days, "currency": "INR", "total_earnings": total, "completed_deliveries": count, "transactions": transactions}


def request_settlement(db: Session, partner: DeliveryPartner, amount: Decimal, idempotency_key: str) -> DeliverySettlement:
    existing = db.scalar(select(DeliverySettlement).where(
        DeliverySettlement.tenant_id == partner.tenant_id,
        DeliverySettlement.partner_id == partner.id,
        DeliverySettlement.idempotency_key == idempotency_key,
    ).with_for_update())
    if existing is not None:
        if existing.amount != amount:
            raise HTTPException(status_code=409, detail="Idempotency key was already used for a different settlement amount")
        return existing
    wallet = ensure_wallet(db, partner)
    balance = db.scalar(select(func.coalesce(func.sum(DeliveryWalletTransaction.amount), 0)).where(
        DeliveryWalletTransaction.tenant_id == partner.tenant_id,
        DeliveryWalletTransaction.wallet_id == wallet.id,
    )) or Decimal("0")
    reserved = db.scalar(select(func.coalesce(func.sum(DeliverySettlement.amount), 0)).where(
        DeliverySettlement.tenant_id == partner.tenant_id,
        DeliverySettlement.wallet_id == wallet.id,
        DeliverySettlement.status.in_(["PENDING", "APPROVED"]),
    )) or Decimal("0")
    if amount > balance - reserved:
        raise HTTPException(status_code=409, detail="Settlement amount exceeds the available wallet balance")
    settlement = DeliverySettlement(
        tenant_id=partner.tenant_id,
        wallet_id=wallet.id,
        partner_id=partner.id,
        amount=amount,
        currency=wallet.currency,
        status="PENDING",
        idempotency_key=idempotency_key,
    )
    db.add(settlement)
    db.flush()
    return settlement
