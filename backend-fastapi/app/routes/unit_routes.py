# =============================================
# FILE: app/routes/unit_routes.py
# =============================================

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.unit_models import UnitCreate, UnitUpdate
from app.services.unit_service import (
    get_units_service,
    get_unit_service,
    create_unit_service,
    update_unit_service,
    delete_unit_service
)

router = APIRouter()


@router.get("/units")
def get_units(db: Session = Depends(get_db)):
    return get_units_service(db)


@router.get("/units/{unit_id}")
def get_unit(unit_id: int, db: Session = Depends(get_db)):
    return get_unit_service(unit_id, db)


@router.post("/units")
def create_unit(request: UnitCreate, db: Session = Depends(get_db)):
    return create_unit_service(request, db)


@router.put("/units/{unit_id}")
def update_unit(unit_id: int, request: UnitUpdate, db: Session = Depends(get_db)):
    return update_unit_service(unit_id, request, db)


@router.delete("/units/{unit_id}")
def delete_unit(unit_id: int, db: Session = Depends(get_db)):
    return delete_unit_service(unit_id, db)