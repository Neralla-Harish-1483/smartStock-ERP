import argparse

from app.databasemodels import general as _general_models
from app.databasemodels import manufacturer as _manufacturer_models
from app.db_models import TRoles, TUsers
from app.env import SessionLocal
from app.utils.mail import send_master_password
from app.utils.password import generate_password, hash_password


def create_master_user(
    email: str,
    first_name: str,
    last_name: str,
    reset_existing: bool = False,
) -> None:
    with SessionLocal() as db:
        master_role = db.query(TRoles).filter(TRoles.role_id == 1).first()
        if (
            master_role is None
            or master_role.role_name.upper() != "MASTER"
            or not master_role.is_active
            or master_role.is_deleted
        ):
            raise RuntimeError("Expected the MASTER role with role_id 1.")

        existing_user = (
            db.query(TUsers)
            .filter(TUsers.username == email)
            .first()
        )
        if existing_user is not None and not reset_existing:
            raise RuntimeError(f"A user with username {email} already exists.")

        temporary_password = generate_password()
        user = existing_user
        if user is None:
            user = TUsers(
                username=email,
                firstname=first_name,
                lastname=last_name,
                role_id=master_role.role_id,
                status=True,
            )
        elif user.role_id != master_role.role_id or user.is_deleted:
            raise RuntimeError(
                f"The existing account {email} is not an active master user."
            )

        user.password = hash_password(temporary_password)
        db.add(user)
        db.commit()

    if not send_master_password(email, temporary_password):
        raise RuntimeError(
            "The master user was created, but the temporary password email "
            "could not be sent. Check the mail configuration and use the "
            "check-email endpoint to request another temporary password."
        )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Create a master user and email a temporary password."
    )
    parser.add_argument("email")
    parser.add_argument("first_name")
    parser.add_argument("last_name")
    parser.add_argument(
        "--reset-existing",
        action="store_true",
        help="Generate and email a new temporary password for an existing master user.",
    )
    args = parser.parse_args()

    create_master_user(
        args.email,
        args.first_name,
        args.last_name,
        reset_existing=args.reset_existing,
    )
    print(f"Master user {args.email} is ready; temporary password emailed.")


if __name__ == "__main__":
    main()
