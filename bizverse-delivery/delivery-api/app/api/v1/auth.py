from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models import DeliveryAdminAccount, DeliveryPartner
from app.schemas import AdminAuthResponse, AdminLoginRequest, AdminRegisterRequest, PartnerApplicationRequest, PartnerAuthResponse, PartnerLoginRequest
from app.services.admin_auth import DUMMY_PASSWORD_HASH, hash_password, verify_password
from app.services.finance import ensure_wallet

router = APIRouter(prefix="/auth", tags=["admin authentication"])
TOKEN_TTL = timedelta(hours=12)


def _auth_response(account: DeliveryAdminAccount) -> AdminAuthResponse:
    settings = get_settings()
    if not settings.jwt_secret_key:
        raise HTTPException(status_code=503, detail="Admin sign-in is not configured on this delivery API")
    now = datetime.now(timezone.utc)
    expires_at = now + TOKEN_TTL
    access_token = jwt.encode(
        {
            "iss": settings.jwt_issuer,
            "sub": str(account.id),
            "tenant_id": str(account.tenant_id),
            "role": "delivery_admin",
            "iat": now,
            "exp": expires_at,
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return AdminAuthResponse(
        access_token=access_token,
        expires_at=expires_at,
        admin_id=account.id,
        tenant_id=account.tenant_id,
        display_name=account.display_name,
        email=account.email,
        workspace_name=account.workspace_name,
    )


@router.post("/register", response_model=AdminAuthResponse, status_code=status.HTTP_201_CREATED)
def register_admin(body: AdminRegisterRequest, db: Session = Depends(get_db)) -> AdminAuthResponse:
    if not get_settings().jwt_secret_key:
        raise HTTPException(status_code=503, detail="Admin sign-in is not configured on this delivery API")
    if db.scalar(select(DeliveryAdminAccount.id).where(DeliveryAdminAccount.email == body.email)) is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    account = DeliveryAdminAccount(
        tenant_id=uuid4(),
        email=body.email,
        display_name=body.display_name,
        workspace_name=body.workspace_name,
        password_hash=hash_password(body.password),
    )
    db.add(account)
    try:
        db.flush()
        response = _auth_response(account)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    except Exception:
        db.rollback()
        raise
    return response


@router.post("/login", response_model=AdminAuthResponse)
def login_admin(body: AdminLoginRequest, db: Session = Depends(get_db)) -> AdminAuthResponse:
    account = db.scalar(select(DeliveryAdminAccount).where(DeliveryAdminAccount.email == body.email))
    password_hash = account.password_hash if account is not None else DUMMY_PASSWORD_HASH
    if not verify_password(body.password, password_hash) or account is None:
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return _auth_response(account)


def _partner_auth_response(partner: DeliveryPartner) -> PartnerAuthResponse:
    settings = get_settings()
    if not settings.jwt_secret_key:
        raise HTTPException(status_code=503, detail="Partner sign-in is not configured on this delivery API")
    now = datetime.now(timezone.utc)
    expires_at = now + TOKEN_TTL
    access_token = jwt.encode(
        {
            "iss": settings.jwt_issuer,
            "sub": str(partner.id),
            "tenant_id": str(partner.tenant_id),
            "role": "delivery_partner",
            "iat": now,
            "exp": expires_at,
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return PartnerAuthResponse(
        access_token=access_token,
        expires_at=expires_at,
        partner_id=partner.id,
        display_name=partner.display_name or "Delivery partner",
        mobile=partner.mobile or "",
        verification_status=partner.verification_status,
    )


@router.post("/partner/apply", response_model=PartnerAuthResponse, status_code=status.HTTP_201_CREATED)
def apply_as_partner(body: PartnerApplicationRequest, db: Session = Depends(get_db)) -> PartnerAuthResponse:
    settings = get_settings()
    if not settings.jwt_secret_key or settings.public_partner_tenant_id is None:
        raise HTTPException(status_code=503, detail="Partner applications are not configured on this delivery API")
    existing = db.scalar(select(DeliveryPartner.id).where(
        DeliveryPartner.tenant_id == settings.public_partner_tenant_id,
        DeliveryPartner.mobile == body.mobile,
    ))
    if existing is not None:
        raise HTTPException(status_code=409, detail="An application already exists for this mobile number. Sign in to check its status.")
    partner = DeliveryPartner(
        tenant_id=settings.public_partner_tenant_id,
        external_partner_id=f"mobile:{body.mobile}",
        display_name=body.display_name,
        mobile=body.mobile,
        password_hash=hash_password(body.password),
        vehicle_type=body.vehicle_type,
        max_weight_kg=body.max_weight_kg,
        zone_code=settings.partner_default_zone_code,
        verification_status="UNDER_REVIEW",
    )
    db.add(partner)
    try:
        db.flush()
        ensure_wallet(db, partner)
        response = _partner_auth_response(partner)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An application already exists for this mobile number") from exc
    except Exception:
        db.rollback()
        raise
    return response


@router.post("/partner/login", response_model=PartnerAuthResponse)
def login_partner(body: PartnerLoginRequest, db: Session = Depends(get_db)) -> PartnerAuthResponse:
    tenant_id = get_settings().public_partner_tenant_id
    if tenant_id is None:
        raise HTTPException(status_code=503, detail="Partner sign-in is not configured on this delivery API")
    partner = db.scalar(select(DeliveryPartner).where(
        DeliveryPartner.tenant_id == tenant_id,
        DeliveryPartner.mobile == body.mobile,
    ))
    password_hash = partner.password_hash if partner is not None and partner.password_hash else DUMMY_PASSWORD_HASH
    if not verify_password(body.password, password_hash) or partner is None:
        raise HTTPException(status_code=401, detail="Mobile number or password is incorrect")
    return _partner_auth_response(partner)
