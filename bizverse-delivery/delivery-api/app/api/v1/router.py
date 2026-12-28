from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.admin import router as admin_router
from app.api.v1.dispatch import router as dispatch_router
from app.api.v1.partners import router as partner_router
from app.api.v1.pricing import router as pricing_router
from app.api.v1.requests import router as request_router
from app.api.v1.tracking import router as tracking_router

router = APIRouter()
router.include_router(auth_router)
router.include_router(admin_router)
router.include_router(pricing_router)
router.include_router(request_router)
router.include_router(partner_router)
router.include_router(dispatch_router)
router.include_router(tracking_router)


@router.get("/health", tags=["system"])
def health() -> dict[str, str]:
    """Return process health without exposing configuration or dependency state."""
    return {"status": "ok", "service": "bizverse-go-delivery"}
