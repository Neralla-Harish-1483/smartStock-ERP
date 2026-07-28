from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.env import get_db

from app.models.loginModels.login import (
    EmailRequest,
    LoginRequest,
    LogoutRequest,
    ResetRequest
)

from app.services.login_service import (
    check_email_service,
    login_service,
    logout_service,
    reset_password_service
)

router = APIRouter()


@router.post("/check-email")
def check_email(
    request: EmailRequest,
    db: Session = Depends(get_db)
):
    print("check_email is calling from the routes")
    return check_email_service(request, db)


@router.post("/resetPassword")
def reset_password(
    request: ResetRequest,
    db: Session = Depends(get_db)
):
    return reset_password_service(request, db)


@router.post("/login")
def login(
    request: LoginRequest,
    db: Session = Depends(get_db)
):
    return login_service(request, db)


@router.post("/logout")
def logout(
    request: LogoutRequest,
    db: Session = Depends(get_db)
):
    return logout_service(request, db)