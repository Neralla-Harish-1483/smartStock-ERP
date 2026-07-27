from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from sqlalchemy.orm import Session
import bcrypt

from app.env import get_db
from app.db_models import TUsers
from app.utils.password import generate_password
from app.utils.mail import send_master_password,send_password_reset_confirmation
from app.models.loginModels.login import LoginRequest,EmailRequest,LogoutRequest,ResetRequest

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def hash_password(password: str):

    return bcrypt.hashpw(
        password.encode(),
        bcrypt.gensalt()
    ).decode()


@app.post("/check-email")
def check_email(
    request: EmailRequest,
    db: Session = Depends(get_db)
):

    print("/check-email called",request)

    try:

        user = db.query(TUsers).filter(
            TUsers.username == request.email
        ).first()

        print("User details: ",user.role
        )

        if user is None:

            return {
                "status": False,
                "message": "Email not registered"
            }

        # MASTER LOGIN
        if user.role.upper() == "MASTER":

            temp_password = generate_password()
            print("temporary Password: ",temp_password)

            hashed_password = hash_password(temp_password)
            print("Hashpassword: ",hashed_password)

            # Update database with new hashed password
            user.password = hashed_password
            db.add(user)
            db.commit()
            db.refresh(user)
            print("user password updated: ",user.password)

            # Send plain password to email
            send_master_password(
                user.username,
                temp_password
            )

            return {
                "status": True,
                "isMaster": True,
                "message": "Temporary password sent successfully"
            }

        # Regular User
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

    finally:

        db.close()


@app.post("/resetPassword")
def reset_password(
    request: ResetRequest,
    db: Session = Depends(get_db)
):
    print("Reset Password Api Called", request)
    
    try:
        # Find the user by email
        user = db.query(TUsers).filter(
            TUsers.username == request.email
        ).first()
        
        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }
        
        # Hash the new password
        hashed_password = hash_password(request.password)
        
        # Update user's password
        user.password = hashed_password
        db.add(user)
        db.commit()
        db.refresh(user)
        
        print(f"Password reset successfully for user: {user.username}")
        
        # Send password reset confirmation email
        email_sent = send_password_reset_confirmation(
            user.username,
            user.firstname
        )
        
        if not email_sent:
            print(f"Warning: Failed to send confirmation email to {user.username}")
            # Still return success since password was reset, but note email failure
            return {
                "status": True,
                "message": "Password reset successful, but confirmation email could not be sent"
            }
        
        return {
            "status": True,
            "message": "Password reset successful. Confirmation email has been sent."
        }
        
    except Exception as e:
        db.rollback()
        print(f"Error in reset_password: {str(e)}")
        return {
            "status": False,
            "message": f"Error resetting password: {str(e)}"
        }
    finally:
        db.close()


@app.post("/login")
def login(
    request: LoginRequest,
    db: Session = Depends(get_db)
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
        db.commit()
        return {
            "status": True,
            "message": "Login Successful",
            "user": {
                "userid": user.userid,
                "username": user.username,
                "firstname": user.firstname,
                "lastname": user.lastname,
                "mobilenumber": user.mobilenumber,
                "role": user.role
            }
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e)
        }

@app.post("/logout")
def logout(request: LogoutRequest, db: Session = Depends(get_db)):
    print("Logout Called: ",LogoutRequest)

    user = db.query(TUsers).filter(
        TUsers.userid == request.userid
    ).first()

    if user is None:
        return {
            "status": False,
            "message": "User not found"
        }

    user.isactive = False

    db.commit()

    return {
        "status": True,
        "message": "Logout Successful"
    }