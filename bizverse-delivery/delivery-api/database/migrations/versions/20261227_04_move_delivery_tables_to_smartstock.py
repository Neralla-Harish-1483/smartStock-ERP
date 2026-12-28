"""Move delivery tables into Smart Stock's shared schema.

Revision ID: 20261227_04
Revises: 20261227_03
"""

from alembic import op

revision = "20261227_04"
down_revision = "20261227_03"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS smartstock")
    op.execute("""
        DO $$
        DECLARE delivery_table RECORD;
        BEGIN
            IF to_regnamespace('bizverse_delivery') IS NOT NULL THEN
                FOR delivery_table IN
                    SELECT tablename
                    FROM pg_tables
                    WHERE schemaname = 'bizverse_delivery'
                LOOP
                    IF to_regclass(format('smartstock.%I', delivery_table.tablename)) IS NOT NULL THEN
                        RAISE EXCEPTION 'Cannot move delivery table %, a table with that name already exists in smartstock', delivery_table.tablename;
                    END IF;
                    EXECUTE format('ALTER TABLE bizverse_delivery.%I SET SCHEMA smartstock', delivery_table.tablename);
                END LOOP;
                EXECUTE 'DROP SCHEMA bizverse_delivery';
            END IF;
        END $$
    """)


def downgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS bizverse_delivery")
    op.execute("""
        DO $$
        DECLARE delivery_table RECORD;
        BEGIN
            FOR delivery_table IN
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'smartstock'
                  AND tablename IN (
                    'admin_accounts', 'pricing_rules', 'partners', 'delivery_requests',
                    'delivery_assignments', 'delivery_status_history', 'integration_outbox',
                    'partner_wallets', 'partner_settlements', 'wallet_transactions'
                  )
            LOOP
                EXECUTE format('ALTER TABLE smartstock.%I SET SCHEMA bizverse_delivery', delivery_table.tablename);
            END LOOP;
        END $$
    """)
