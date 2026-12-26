from sqlalchemy.orm import Session
import bcrypt
from app.utils.token import create_access_token

from app.db_models import TUsers,TRolePermissions
from app.models.loginModels.login import (
    EmailRequest,
    LoginRequest,
    LogoutRequest,
    ResetRequest
)

from app.utils.mail import (
    send_master_password,
    send_password_reset_confirmation
)
from app.utils.password import (
    generate_password,
    hash_password as hash_temporary_password,
)


def hash_password(password: str):

    return bcrypt.hashpw(
        password.encode(),
        bcrypt.gensalt()
    ).decode()


###########################################################
# CHECK EMAIL
###########################################################

def check_email_service(
    request: EmailRequest,
    db: Session
):

    print("/check-email called", request)

    try:

        user = (
            db.query(TUsers)
            .filter(TUsers.username == request.email)
            .first()
        )

        if user is None:

            return {
                "status": False,
                "message": "Email not registered"
            }

        print("User Role :", user.role_id)

        # Master Login
        if user.role_id == 1:
            previous_password_hash = user.password
            temporary_password = generate_password()
            user.password = hash_temporary_password(temporary_password)
            db.add(user)
            db.commit()

            email_sent = send_master_password(
                request.email,
                temporary_password,
            )
            if not email_sent:
                user.password = previous_password_hash
                db.add(user)
                db.commit()

            return {
                "status": True,
                "isMaster": True,
                "emailSent": email_sent,
                "message": (
                    "Temporary password sent to your email."
                    if email_sent
                    else "Email could not be sent; your existing password is unchanged."
                ),
            }

        return {
            "status": True,
            "isMaster": False,
            "message": "Regular User"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# RESET PASSWORD
###########################################################

def reset_password_service(
    request: ResetRequest,
    db: Session
):

    print("/resetPassword called")

    try:

        user = (
            db.query(TUsers)
            .filter(TUsers.username == request.email)
            .first()
        )

        if user is None:

            return {
                "status": False,
                "message": "User not found"
            }

        hashed_password = hash_password(
            request.password
        )

        user.password = hashed_password

        db.add(user)
        db.commit()
        db.refresh(user)

        send_password_reset_confirmation(
            user.username,
            user.firstname
        )

        return {
            "status": True,
            "message": "Password reset successful"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# LOGIN
###########################################################
def login_service(
    request: LoginRequest,
    db: Session
):

    print("/login called")

    try:

        # Check User
        user = (
            db.query(TUsers)
            .filter(TUsers.username == request.username)
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User Not Found"
            }

        # Validate Password
        password_valid = bcrypt.checkpw(
            request.password.encode(),
            user.password.encode()
        )

        if not password_valid:
            return {
                "status": False,
                "message": "Invalid Password"
            }

        # Update Login Status
        user.isactive = True

        db.add(user)
        db.commit()
        db.refresh(user)

        # ---------------------------------------------
        # Fetch Role Permissions
        # ---------------------------------------------

        role_permissions = (
            db.query(TRolePermissions)
            .filter(TRolePermissions.role_id == user.role_id)
            .all()
        )

        permissions = []

        for permission in role_permissions:

            permissions.append({

                "role_permission_id": permission.role_permission_id,

                "role_id": permission.role_id,

                "permission_id": permission.permission_id,

                "can_view": permission.can_view,

                "can_add": permission.can_add,

                "can_edit": permission.can_edit,

                "can_delete": permission.can_delete,

                "can_approve": permission.can_approve

            })

        # ---------------------------------------------
        # Create JWT Token
        # ---------------------------------------------

        from app.services.workforce_access import platform_user, staff_stores
        token_data = {
            "pharmacy_staff": not platform_user(user) and bool(staff_stores(db, user)),
            "userid": user.userid,
            "username": user.username,
            "firstname": user.firstname,
            "lastname": user.lastname,
            "mobilenumber": user.mobilenumber,
            "role_id": user.role_id,
            "role_name": user.role_master.role_name,
            "warehouse_id": user.warehouse_id,
            "permissions": permissions
        }

        access_token = create_access_token(token_data)

        return {

            "status": True,

            "message": "Login Successful",

            "access_token": access_token,

            "token_type": "Bearer"

        }

    except Exception as e:

        db.rollback()

        return {

            "status": False,

            "message": str(e)

        }

###########################################################
# LOGOUT
###########################################################

def logout_service(
    request: LogoutRequest,
    db: Session
):

    print("/logout called")

    try:

        user = (
            db.query(TUsers)
            .filter(TUsers.userid == request.userid)
            .first()
        )

        if user is None:

            return {
                "status": False,
                "message": "User not found"
            }

        user.isactive = False

        db.add(user)
        db.commit()

        return {
            "status": True,
            "message": "Logout Successful"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }