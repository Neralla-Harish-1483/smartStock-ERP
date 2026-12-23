from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.db_models import TApprovalStatus


_APPROVAL_STATUSES = (
    ("Pending", "Request is waiting for approval.", 1),
    ("Approved", "Request has been approved.", 2),
    ("Rejected", "Request has been rejected.", 3),
    ("Cancelled", "Request has been cancelled.", 4),
    ("Under Review", "Request is currently being reviewed.", 5),
)


def migrate_approval_statuses(connection):
    for name, description, display_order in _APPROVAL_STATUSES:
        existing = connection.execute(
            text(
                """
                SELECT approval_status_id, is_active, is_deleted
                FROM t_approval_status
                WHERE lower(trim(approval_name)) = lower(:name)
                ORDER BY approval_status_id
                LIMIT 1
                """
            ),
            {"name": name},
        ).mappings().first()

        if existing is None:
            connection.execute(
                text(
                    """
                    INSERT INTO t_approval_status (
                        approval_name, approval_description, display_order,
                        is_active, is_deleted
                    )
                    VALUES (
                        :name, :description, :display_order, true, false
                    )
                    """
                ),
                {
                    "name": name,
                    "description": description,
                    "display_order": display_order,
                },
            )
        elif not existing["is_active"] or existing["is_deleted"]:
            connection.execute(
                text(
                    """
                    UPDATE t_approval_status
                    SET is_active = true, is_deleted = false
                    WHERE approval_status_id = :status_id
                    """
                ),
                {"status_id": existing["approval_status_id"]},
            )


def get_active_approval_status(status_name: str, db: Session):
    return (
        db.query(TApprovalStatus)
        .filter(
            func.lower(func.trim(TApprovalStatus.approval_name))
            == status_name.strip().lower(),
            TApprovalStatus.is_active.is_(True),
            TApprovalStatus.is_deleted.is_(False),
        )
        .first()
    )
