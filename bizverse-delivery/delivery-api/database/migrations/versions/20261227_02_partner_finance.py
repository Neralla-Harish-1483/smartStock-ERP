"""Add an append-only partner earnings and settlement ledger.

Revision ID: 20261227_02
Revises: 20261227_01
"""

from alembic import op

revision = "20261227_02"
down_revision = "20261227_01"
branch_labels = None
depends_on = None

SCHEMA = "smartstock"


def upgrade() -> None:
    op.execute(f"""
        CREATE TABLE {SCHEMA}.partner_wallets (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            partner_id UUID NOT NULL REFERENCES {SCHEMA}.partners(id) ON DELETE CASCADE,
            currency VARCHAR(3) NOT NULL DEFAULT 'INR',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT uq_delivery_wallet_partner UNIQUE (tenant_id, partner_id)
        )
    """)
    op.execute(f"""
        CREATE TABLE {SCHEMA}.partner_settlements (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            wallet_id UUID NOT NULL REFERENCES {SCHEMA}.partner_wallets(id) ON DELETE CASCADE,
            partner_id UUID NOT NULL REFERENCES {SCHEMA}.partners(id) ON DELETE CASCADE,
            amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
            currency VARCHAR(3) NOT NULL DEFAULT 'INR',
            status VARCHAR(16) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED','PAID')),
            idempotency_key VARCHAR(160) NOT NULL,
            requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            reviewed_at TIMESTAMPTZ,
            reviewed_by VARCHAR(120),
            payout_reference VARCHAR(160),
            rejection_reason VARCHAR(500),
            CONSTRAINT uq_delivery_settlement_idempotency UNIQUE (tenant_id, partner_id, idempotency_key)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_settlement_queue ON {SCHEMA}.partner_settlements (tenant_id, status, requested_at)")
    op.execute(f"""
        CREATE TABLE {SCHEMA}.wallet_transactions (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            wallet_id UUID NOT NULL REFERENCES {SCHEMA}.partner_wallets(id) ON DELETE CASCADE,
            partner_id UUID NOT NULL REFERENCES {SCHEMA}.partners(id) ON DELETE CASCADE,
            request_id UUID REFERENCES {SCHEMA}.delivery_requests(id),
            settlement_id UUID REFERENCES {SCHEMA}.partner_settlements(id),
            kind VARCHAR(16) NOT NULL CHECK (kind IN ('EARNING','SETTLEMENT','ADJUSTMENT')),
            amount NUMERIC(12,2) NOT NULL CHECK (amount <> 0),
            currency VARCHAR(3) NOT NULL DEFAULT 'INR',
            idempotency_key VARCHAR(180) NOT NULL,
            description VARCHAR(240) NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT uq_delivery_wallet_transaction_idempotency UNIQUE (tenant_id, idempotency_key)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_wallet_transaction_partner_date ON {SCHEMA}.wallet_transactions (tenant_id, partner_id, created_at)")


def downgrade() -> None:
    op.execute(f"DROP TABLE {SCHEMA}.wallet_transactions")
    op.execute(f"DROP TABLE {SCHEMA}.partner_settlements")
    op.execute(f"DROP TABLE {SCHEMA}.partner_wallets")
