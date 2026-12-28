"""Add self-service delivery admin accounts and isolated workspaces.

Revision ID: 20261227_03
Revises: 20261227_02
"""

from alembic import op

revision = "20261227_03"
down_revision = "20261227_02"
branch_labels = None
depends_on = None

SCHEMA = "smartstock"


def upgrade() -> None:
    op.execute(f"""
        CREATE TABLE {SCHEMA}.admin_accounts (
            id UUID PRIMARY KEY,
            tenant_id UUID NOT NULL,
            email VARCHAR(254) NOT NULL,
            display_name VARCHAR(100) NOT NULL,
            workspace_name VARCHAR(120) NOT NULL,
            password_hash VARCHAR(256) NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT uq_delivery_admin_email UNIQUE (email)
        )
    """)
    op.execute(f"CREATE INDEX ix_delivery_admin_tenant ON {SCHEMA}.admin_accounts (tenant_id)")


def downgrade() -> None:
    op.execute(f"DROP TABLE {SCHEMA}.admin_accounts")
