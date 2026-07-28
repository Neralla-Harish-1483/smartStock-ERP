from sqlalchemy.orm import Session
import bcrypt

from app.db_models import TUsers
from app.models.loginModels.login import (
    EmailRequest,
    LoginRequest,
    LogoutRequest,
    ResetRequest
)

from app.utils.password import generate_password
from app.utils.mail import (
    send_master_password,
    send_password_reset_confirmation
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

        print("User Role :", user.role)

        # Master Login
        if user.role.upper() == "MASTER":

            temporary_password = generate_password()

            print("Temporary Password :", temporary_password)

            hashed_password = hash_password(
                temporary_password
            )

            print("Hash Password :", hashed_password)

            user.password = hashed_password

            db.add(user)
            db.commit()
            db.refresh(user)

            print("Password Updated Successfully")

            send_master_password(
                user.username,
                temporary_password
            )

            return {
                "status": True,
                "isMaster": True,
                "message": "Temporary password sent successfully"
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

        password_valid = bcrypt.checkpw(
            request.password.encode(),
            user.password.encode()
        )

        if not password_valid:

            return {
                "status": False,
                "message": "Invalid Password"
            }

        user.isactive = True

        db.add(user)
        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "Login Successful",
            "user": {
                "userid": user.userid,
                "username": user.username,
                "firstname": user.firstname,
                "lastname": user.lastname,
                "mobilenumber": user.mobilenumber,
                "role": user.role,
                "isactive": user.isactive,
            }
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