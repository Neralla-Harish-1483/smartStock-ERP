"""Add partner application credentials to Smart Stock's shared schema.

Revision ID: 20261227_05
Revises: 20261227_04
"""

from alembic import op
import sqlalchemy as sa


revision = "20261227_05"
down_revision = "20261227_04"
branch_labels = None
depends_on = None
SCHEMA = "smartstock"


def upgrade() -> None:
    op.add_column("partners", sa.Column("display_name", sa.String(length=150), nullable=True), schema=SCHEMA)
    op.add_column("partners", sa.Column("mobile", sa.String(length=20), nullable=True), schema=SCHEMA)
    op.add_column("partners", sa.Column("password_hash", sa.String(length=200), nullable=True), schema=SCHEMA)
    op.create_index(
        "uq_delivery_partner_mobile",
        "partners",
        ["tenant_id", "mobile"],
        unique=True,
        schema=SCHEMA,
        postgresql_where=sa.text("mobile IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_delivery_partner_mobile", table_name="partners", schema=SCHEMA)
    op.drop_column("partners", "password_hash", schema=SCHEMA)
    op.drop_column("partners", "mobile", schema=SCHEMA)
    op.drop_column("partners", "display_name", schema=SCHEMA)
