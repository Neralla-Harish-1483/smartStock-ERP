from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


DELIVERY_SCHEMA = "smartstock"


class Base(DeclarativeBase):
    pass


class DeliveryAdminAccount(Base):
    __tablename__ = "admin_accounts"
    __table_args__ = (
        UniqueConstraint("email", name="uq_delivery_admin_email"),
        Index("ix_delivery_admin_tenant", "tenant_id"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    email: Mapped[str] = mapped_column(String(254), nullable=False)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    workspace_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class DeliveryPricingRule(Base):
    __tablename__ = "pricing_rules"
    __table_args__ = (
        Index("ix_delivery_pricing_tenant", "tenant_id", "zone_code", "vehicle_type", "active"),
        UniqueConstraint("tenant_id", "zone_code", "vehicle_type", "version", name="uq_delivery_pricing_version"),
        CheckConstraint("base_customer_fee >= 0 AND per_km_customer_fee >= 0 AND per_kg_customer_fee >= 0", name="ck_delivery_customer_price_nonnegative"),
        CheckConstraint("base_partner_earning >= 0 AND per_km_partner_earning >= 0 AND per_kg_partner_earning >= 0", name="ck_delivery_partner_price_nonnegative"),
        CheckConstraint("tax_percent >= 0 AND tax_percent <= 100", name="ck_delivery_tax_range"),
        CheckConstraint("platform_commission_percent >= 0 AND platform_commission_percent <= 100", name="ck_delivery_commission_range"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    zone_code: Mapped[str] = mapped_column(String(80), nullable=False, default="DEFAULT")
    vehicle_type: Mapped[str] = mapped_column(String(40), nullable=False, default="ANY")
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    base_customer_fee: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    per_km_customer_fee: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    per_kg_customer_fee: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=Decimal("0"))
    base_partner_earning: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    per_km_partner_earning: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    per_kg_partner_earning: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=Decimal("0"))
    business_contribution: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=Decimal("0"))
    platform_commission_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("0"))
    tax_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("0"))
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class DeliveryPartner(Base):
    __tablename__ = "partners"
    __table_args__ = (
        UniqueConstraint("tenant_id", "external_partner_id", name="uq_delivery_partner_external"),
        CheckConstraint("max_weight_kg > 0", name="ck_delivery_partner_capacity_positive"),
        Index("ix_delivery_partner_dispatch", "tenant_id", "verification_status", "is_online", "vehicle_type"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    external_partner_id: Mapped[str] = mapped_column(String(100), nullable=False)
    display_name: Mapped[str | None] = mapped_column(String(150))
    mobile: Mapped[str | None] = mapped_column(String(20))
    password_hash: Mapped[str | None] = mapped_column(String(200))
    verification_status: Mapped[str] = mapped_column(String(32), nullable=False, default="UNDER_REVIEW")
    vehicle_type: Mapped[str] = mapped_column(String(40), nullable=False)
    max_weight_kg: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=Decimal("20"))
    zone_code: Mapped[str] = mapped_column(String(80), nullable=False, default="DEFAULT")
    is_online: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    location_accuracy_meters: Mapped[int | None] = mapped_column(Integer)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    modified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class DeliveryRequest(Base):
    __tablename__ = "delivery_requests"
    __table_args__ = (
        UniqueConstraint("tenant_id", "idempotency_key", name="uq_delivery_request_idempotency"),
        UniqueConstraint("tenant_id", "external_order_id", name="uq_delivery_request_order"),
        CheckConstraint("package_count > 0 AND package_weight_kg > 0", name="ck_delivery_package_measurements_positive"),
        CheckConstraint("customer_delivery_fee >= 0 AND partner_earnings >= 0 AND tax_amount >= 0", name="ck_delivery_amounts_nonnegative"),
        Index("ix_delivery_request_state", "tenant_id", "state", "created_at"),
        Index("ix_delivery_request_assigned_partner", "tenant_id", "assigned_partner_id", "state"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(160), nullable=False)
    request_fingerprint: Mapped[str] = mapped_column(String(64), nullable=False)
    external_order_id: Mapped[str] = mapped_column(String(120), nullable=False)
    external_business_id: Mapped[str] = mapped_column(String(120), nullable=False)
    external_store_id: Mapped[str] = mapped_column(String(120), nullable=False)
    external_customer_id: Mapped[str | None] = mapped_column(String(120))
    store_display_name: Mapped[str] = mapped_column(String(150), nullable=False)
    pickup_address: Mapped[str] = mapped_column(Text, nullable=False)
    dropoff_address: Mapped[str] = mapped_column(Text, nullable=False)
    dropoff_area: Mapped[str] = mapped_column(String(180), nullable=False)
    zone_code: Mapped[str] = mapped_column(String(80), nullable=False, default="DEFAULT")
    pickup_latitude: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    pickup_longitude: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    dropoff_latitude: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    dropoff_longitude: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    state: Mapped[str] = mapped_column(String(32), nullable=False, default="DELIVERY_REQUESTED")
    required_vehicle_type: Mapped[str | None] = mapped_column(String(40))
    package_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    package_weight_kg: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=Decimal("1"))
    package_type: Mapped[str] = mapped_column(String(50), nullable=False, default="GENERAL")
    payment_mode: Mapped[str] = mapped_column(String(24), nullable=False, default="PREPAID")
    zone_price_version: Mapped[int] = mapped_column(Integer, nullable=False)
    estimated_distance_km: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    estimated_duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    customer_delivery_fee: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    business_contribution: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    platform_commission: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    partner_earnings: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    platform_revenue: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    pickup_code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    delivery_code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    assigned_partner_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partners.id"))
    scheduled_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    modified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    delivered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class DeliveryAssignment(Base):
    __tablename__ = "delivery_assignments"
    __table_args__ = (
        UniqueConstraint("request_id", "partner_id", name="uq_delivery_assignment_candidate"),
        Index("uq_delivery_assignment_active_request", "request_id", unique=True, postgresql_where=Text("status IN ('ACCEPTED','ACTIVE')")),
        Index("ix_delivery_assignment_partner", "tenant_id", "partner_id", "status"),
        Index("ix_delivery_assignment_request_status", "tenant_id", "request_id", "status"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    request_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.delivery_requests.id", ondelete="CASCADE"), nullable=False)
    partner_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partners.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="OFFERED")
    offered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class DeliveryStatusEvent(Base):
    __tablename__ = "delivery_status_history"
    __table_args__ = (Index("ix_delivery_status_history_request", "tenant_id", "request_id", "occurred_at"), {"schema": DELIVERY_SCHEMA})

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    request_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.delivery_requests.id", ondelete="CASCADE"), nullable=False)
    previous_state: Mapped[str | None] = mapped_column(String(32))
    current_state: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_id: Mapped[str] = mapped_column(String(120), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(40), nullable=False)
    details: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class DeliveryOutboxEvent(Base):
    __tablename__ = "integration_outbox"
    __table_args__ = (Index("ix_delivery_outbox_pending", "tenant_id", "created_at", postgresql_where=Text("published_at IS NULL")), {"schema": DELIVERY_SCHEMA})

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    request_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.delivery_requests.id", ondelete="CASCADE"), nullable=False)
    event_type: Mapped[str] = mapped_column(String(80), nullable=False)
    payload: Mapped[dict] = mapped_column(JSONB, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class DeliveryWallet(Base):
    __tablename__ = "partner_wallets"
    __table_args__ = (
        UniqueConstraint("tenant_id", "partner_id", name="uq_delivery_wallet_partner"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    partner_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partners.id", ondelete="CASCADE"), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class DeliverySettlement(Base):
    __tablename__ = "partner_settlements"
    __table_args__ = (
        UniqueConstraint("tenant_id", "partner_id", "idempotency_key", name="uq_delivery_settlement_idempotency"),
        CheckConstraint("amount > 0", name="ck_delivery_settlement_amount_positive"),
        CheckConstraint("status IN ('PENDING','APPROVED','REJECTED','PAID')", name="ck_delivery_settlement_status"),
        Index("ix_delivery_settlement_queue", "tenant_id", "status", "requested_at"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    wallet_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partner_wallets.id", ondelete="CASCADE"), nullable=False)
    partner_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partners.id", ondelete="CASCADE"), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="PENDING")
    idempotency_key: Mapped[str] = mapped_column(String(160), nullable=False)
    requested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reviewed_by: Mapped[str | None] = mapped_column(String(120))
    payout_reference: Mapped[str | None] = mapped_column(String(160))
    rejection_reason: Mapped[str | None] = mapped_column(String(500))


class DeliveryWalletTransaction(Base):
    __tablename__ = "wallet_transactions"
    __table_args__ = (
        UniqueConstraint("tenant_id", "idempotency_key", name="uq_delivery_wallet_transaction_idempotency"),
        CheckConstraint("amount <> 0", name="ck_delivery_wallet_transaction_nonzero"),
        CheckConstraint("kind IN ('EARNING','SETTLEMENT','ADJUSTMENT')", name="ck_delivery_wallet_transaction_kind"),
        Index("ix_delivery_wallet_transaction_partner_date", "tenant_id", "partner_id", "created_at"),
        {"schema": DELIVERY_SCHEMA},
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), nullable=False)
    wallet_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partner_wallets.id", ondelete="CASCADE"), nullable=False)
    partner_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partners.id", ondelete="CASCADE"), nullable=False)
    request_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.delivery_requests.id"))
    settlement_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey(f"{DELIVERY_SCHEMA}.partner_settlements.id"))
    kind: Mapped[str] = mapped_column(String(16), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    idempotency_key: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(String(240), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
