import unittest

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.databasemodels import manufacturer as _manufacturer_models
from app.db_models import TApprovalStatus
from app.services.approval_status_service import (
    get_active_approval_status,
    migrate_approval_statuses,
)


class ApprovalStatusMigrationTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        TApprovalStatus.__table__.create(self.engine)

    def tearDown(self):
        self.engine.dispose()

    def test_migration_seeds_expected_statuses_idempotently(self):
        with self.engine.begin() as connection:
            connection.execute(
                text(
                    """
                    INSERT INTO t_approval_status (
                        approval_status_id, approval_name, display_order,
                        is_active, is_deleted
                    )
                    VALUES (22, 'Pending', 1, true, false)
                    """
                )
            )
            migrate_approval_statuses(connection)
            migrate_approval_statuses(connection)

            rows = connection.execute(
                text(
                    """
                    SELECT approval_name, is_active, is_deleted
                    FROM t_approval_status
                    ORDER BY display_order
                    """
                )
            ).mappings().all()

        self.assertEqual(
            [row["approval_name"] for row in rows],
            ["Pending", "Approved", "Rejected", "Cancelled", "Under Review"],
        )
        self.assertTrue(all(row["is_active"] for row in rows))
        self.assertTrue(all(not row["is_deleted"] for row in rows))
        with Session(self.engine) as session:
            pending = get_active_approval_status("Pending", session)
            approved = get_active_approval_status("Approved", session)

        self.assertEqual(pending.approval_status_id, 22)
        self.assertNotEqual(approved.approval_status_id, 2)


if __name__ == "__main__":
    unittest.main()
