"""Create tenant-scoped delivery engine tables in the shared Smart Stock database.

Revision ID: 20261227_01
Revises:
Create Date: 2026-12-27
"""

from alembic import op

revision = "20261227_01"
down_revision = None
branch_labels = None
depends_on = None

SCHEMA = "smartstock"


def upgrade() -> None:
    op.execute(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.pricing_rules (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            zone_code VARCHAR(80) NOT NULL DEFAULT 'DEFAULT',
            vehicle_type VARCHAR(40) NOT NULL DEFAULT 'ANY',
            currency VARCHAR(3) NOT NULL DEFAULT 'INR',
            version INTEGER NOT NULL,
            base_customer_fee NUMERIC(12,2) NOT NULL,
            per_km_customer_fee NUMERIC(12,2) NOT NULL,
            per_kg_customer_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
            base_partner_earning NUMERIC(12,2) NOT NULL,
            per_km_partner_earning NUMERIC(12,2) NOT NULL,
            per_kg_partner_earning NUMERIC(12,2) NOT NULL DEFAULT 0,
            business_contribution NUMERIC(12,2) NOT NULL DEFAULT 0,
            platform_commission_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
            tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
            active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT uq_delivery_pricing_version UNIQUE (tenant_id, zone_code, vehicle_type, version),
            CONSTRAINT ck_delivery_customer_price_nonnegative CHECK (base_customer_fee >= 0 AND per_km_customer_fee >= 0 AND per_kg_customer_fee >= 0),
            CONSTRAINT ck_delivery_partner_price_nonnegative CHECK (base_partner_earning >= 0 AND per_km_partner_earning >= 0 AND per_kg_partner_earning >= 0),
            CONSTRAINT ck_delivery_commission_range CHECK (platform_commission_percent >= 0 AND platform_commission_percent <= 100),
            CONSTRAINT ck_delivery_tax_range CHECK (tax_percent >= 0 AND tax_percent <= 100)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_pricing_tenant ON {SCHEMA}.pricing_rules (tenant_id, zone_code, vehicle_type, active)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.partners (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            external_partner_id VARCHAR(100) NOT NULL,
            verification_status VARCHAR(32) NOT NULL DEFAULT 'UNDER_REVIEW',
            vehicle_type VARCHAR(40) NOT NULL,
            max_weight_kg NUMERIC(8,2) NOT NULL DEFAULT 20,
            zone_code VARCHAR(80) NOT NULL DEFAULT 'DEFAULT',
            is_online BOOLEAN NOT NULL DEFAULT FALSE,
            latitude NUMERIC(10,7),
            longitude NUMERIC(10,7),
            location_accuracy_meters INTEGER,
            last_seen_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            modified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT uq_delivery_partner_external UNIQUE (tenant_id, external_partner_id),
            CONSTRAINT ck_delivery_partner_capacity_positive CHECK (max_weight_kg > 0)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_partner_dispatch ON {SCHEMA}.partners (tenant_id, verification_status, is_online, vehicle_type)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.delivery_requests (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            idempotency_key VARCHAR(160) NOT NULL,
            request_fingerprint VARCHAR(64) NOT NULL,
            external_order_id VARCHAR(120) NOT NULL,
            external_business_id VARCHAR(120) NOT NULL,
            external_store_id VARCHAR(120) NOT NULL,
            external_customer_id VARCHAR(120),
            store_display_name VARCHAR(150) NOT NULL,
            pickup_address TEXT NOT NULL,
            dropoff_address TEXT NOT NULL,
            dropoff_area VARCHAR(180) NOT NULL,
            zone_code VARCHAR(80) NOT NULL DEFAULT 'DEFAULT',
            pickup_latitude NUMERIC(10,7) NOT NULL,
            pickup_longitude NUMERIC(10,7) NOT NULL,
            dropoff_latitude NUMERIC(10,7) NOT NULL,
            dropoff_longitude NUMERIC(10,7) NOT NULL,
            state VARCHAR(32) NOT NULL DEFAULT 'DELIVERY_REQUESTED',
            required_vehicle_type VARCHAR(40),
            package_count INTEGER NOT NULL DEFAULT 1,
            package_weight_kg NUMERIC(8,2) NOT NULL DEFAULT 1,
            package_type VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
            payment_mode VARCHAR(24) NOT NULL DEFAULT 'PREPAID',
            zone_price_version INTEGER NOT NULL,
            estimated_distance_km NUMERIC(8,2) NOT NULL,
            estimated_duration_minutes INTEGER NOT NULL,
            customer_delivery_fee NUMERIC(12,2) NOT NULL,
            business_contribution NUMERIC(12,2) NOT NULL,
            platform_commission NUMERIC(12,2) NOT NULL,
            tax_amount NUMERIC(12,2) NOT NULL,
            partner_earnings NUMERIC(12,2) NOT NULL,
            platform_revenue NUMERIC(12,2) NOT NULL,
            currency VARCHAR(3) NOT NULL,
            pickup_code_hash VARCHAR(64) NOT NULL,
            delivery_code_hash VARCHAR(64) NOT NULL,
            assigned_partner_id UUID REFERENCES {SCHEMA}.partners(id),
            scheduled_for TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            modified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            delivered_at TIMESTAMPTZ,
            CONSTRAINT uq_delivery_request_idempotency UNIQUE (tenant_id, idempotency_key),
            CONSTRAINT uq_delivery_request_order UNIQUE (tenant_id, external_order_id),
            CONSTRAINT ck_delivery_package_measurements_positive CHECK (package_count > 0 AND package_weight_kg > 0),
            CONSTRAINT ck_delivery_amounts_nonnegative CHECK (customer_delivery_fee >= 0 AND partner_earnings >= 0 AND tax_amount >= 0)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_request_state ON {SCHEMA}.delivery_requests (tenant_id, state, created_at)")
    op.execute(f"CREATE INDEX ix_delivery_request_assigned_partner ON {SCHEMA}.delivery_requests (tenant_id, assigned_partner_id, state)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.delivery_assignments (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            request_id UUID NOT NULL REFERENCES {SCHEMA}.delivery_requests(id) ON DELETE CASCADE,
            partner_id UUID NOT NULL REFERENCES {SCHEMA}.partners(id),
            status VARCHAR(20) NOT NULL DEFAULT 'OFFERED',
            offered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            expires_at TIMESTAMPTZ NOT NULL,
            responded_at TIMESTAMPTZ,
            CONSTRAINT uq_delivery_assignment_candidate UNIQUE (request_id, partner_id)
        )
    """)
    op.execute(f"CREATE UNIQUE INDEX uq_delivery_assignment_active_request ON {SCHEMA}.delivery_assignments (request_id) WHERE status IN ('ACCEPTED','ACTIVE')")
    op.execute(f"CREATE INDEX ix_delivery_assignment_partner ON {SCHEMA}.delivery_assignments (tenant_id, partner_id, status)")
    op.execute(f"CREATE INDEX ix_delivery_assignment_request_status ON {SCHEMA}.delivery_assignments (tenant_id, request_id, status)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.delivery_status_history (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            request_id UUID NOT NULL REFERENCES {SCHEMA}.delivery_requests(id) ON DELETE CASCADE,
            previous_state VARCHAR(32),
            current_state VARCHAR(32) NOT NULL,
            actor_id VARCHAR(120) NOT NULL,
            actor_role VARCHAR(40) NOT NULL,
            details JSONB NOT NULL DEFAULT '{{}}'::jsonb,
            occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_status_history_request ON {SCHEMA}.delivery_status_history (tenant_id, request_id, occurred_at)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.integration_outbox (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            request_id UUID NOT NULL REFERENCES {SCHEMA}.delivery_requests(id) ON DELETE CASCADE,
            event_type VARCHAR(80) NOT NULL,
            payload JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            published_at TIMESTAMPTZ
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_outbox_pending ON {SCHEMA}.integration_outbox (tenant_id, created_at) WHERE published_at IS NULL")


def downgrade() -> None:
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.integration_outbox")
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.delivery_status_history")
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.delivery_assignments")
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.delivery_requests")
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.partners")
    op.execute(f"DROP TABLE IF EXISTS {SCHEMA}.pricing_rules")
