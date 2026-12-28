from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Query, WebSocket, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class Principal:
    subject: str
    tenant_id: UUID
    role: str


def _secret() -> str:
    value = get_settings().jwt_secret_key
    if not value:
        raise HTTPException(status_code=503, detail="JWT signing is not configured")
    return value


def _decode(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        claims = jwt.decode(
            token,
            _secret(),
            algorithms=[settings.jwt_algorithm],
            issuer=settings.jwt_issuer,
            options={"require": ["exp", "iss", "sub"]},
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired access token") from exc
    return claims


def _principal(claims: dict[str, Any]) -> Principal:
    try:
        return Principal(
            subject=str(claims["sub"]),
            tenant_id=UUID(str(claims["tenant_id"])),
            role=str(claims["role"]),
        )
    except (KeyError, ValueError, TypeError) as exc:
        raise HTTPException(status_code=401, detail="Access token is missing required claims") from exc


def get_principal(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> Principal:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Bearer authentication is required", headers={"WWW-Authenticate": "Bearer"})
    return _principal(_decode(credentials.credentials))


def require_roles(*roles: str):
    def dependency(principal: Principal = Depends(get_principal)) -> Principal:
        if principal.role not in roles:
            raise HTTPException(status_code=403, detail="This role cannot perform the requested action")
        return principal
    return dependency


def create_tracking_token(tenant_id: UUID, request_id: UUID) -> tuple[str, datetime]:
    settings = get_settings()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=settings.tracking_token_ttl_seconds)
    token = jwt.encode(
        {
            "iss": settings.jwt_issuer,
            "sub": str(request_id),
            "tenant_id": str(tenant_id),
            "scope": "delivery:track",
            "exp": expires_at,
            "iat": datetime.now(timezone.utc),
        },
        _secret(),
        algorithm=settings.jwt_algorithm,
    )
    return token, expires_at


def get_tracking_claims(token: str) -> dict[str, Any]:
    claims = _decode(token)
    if claims.get("scope") != "delivery:track":
        raise HTTPException(status_code=403, detail="Tracking access is required")
    return claims


def websocket_tracking_claims(websocket: WebSocket, token: str | None = Query(default=None)) -> dict[str, Any]:
    if not token:
        raise HTTPException(status_code=401, detail="Tracking token is required")
    return get_tracking_claims(token)
