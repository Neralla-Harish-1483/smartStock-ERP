from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.designationsModels.designations import DesignationCreate, DesignationUpdate
from app.services.designations_service import (
    create_designation,
    delete_designation,
    get_designations,
    update_designation,
)

router = APIRouter()


@router.get("/designations")
def list_designations(db: Session = Depends(get_db)):
    return get_designations(db)


@router.post("/designations")
def add_designation(
    request: DesignationCreate,
    db: Session = Depends(get_db),
):
    return create_designation(request, db)


@router.put("/designations/{designation_id}")
def edit_designation(
    designation_id: int,
    request: DesignationUpdate,
    db: Session = Depends(get_db),
):
    return update_designation(designation_id, request, db)


@router.delete("/designations/{designation_id}")
def remove_designation(
    designation_id: int,
    db: Session = Depends(get_db),
):
    return delete_designation(designation_id, db)
