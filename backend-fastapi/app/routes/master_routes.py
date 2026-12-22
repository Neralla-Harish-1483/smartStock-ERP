from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.master_models import MasterCreate, MasterTypeCreate, MasterTypeUpdate, MasterUpdate
from app.services.master_service import (
    create_master,
    create_master_type,
    delete_master,
    delete_master_type,
    get_masters,
    get_master_types,
    update_master,
    update_master_type,
)

router = APIRouter()


@router.get("/mastertypes")
def list_master_types(db: Session = Depends(get_db)):
    return get_master_types(db)


@router.post("/mastertypes")
def add_master_type(request: MasterTypeCreate, db: Session = Depends(get_db)):
    return create_master_type(request, db)


@router.put("/mastertypes/{master_type_id}")
def edit_master_type(
    master_type_id: int,
    request: MasterTypeUpdate,
    db: Session = Depends(get_db),
):
    return update_master_type(master_type_id, request, db)


@router.delete("/mastertypes/{master_type_id}")
def remove_master_type(master_type_id: int, db: Session = Depends(get_db)):
    return delete_master_type(master_type_id, db)


@router.get("/masters")
def list_masters(
    master_type_id: int = Query(gt=0),
    db: Session = Depends(get_db),
):
    return get_masters(master_type_id, db)


@router.post("/masters")
def add_master(request: MasterCreate, db: Session = Depends(get_db)):
    return create_master(request, db)


@router.put("/masters/{master_id}")
def edit_master(
    master_id: int,
    request: MasterUpdate,
    db: Session = Depends(get_db),
):
    return update_master(master_id, request, db)


@router.delete("/masters/{master_id}")
def remove_master(master_id: int, db: Session = Depends(get_db)):
    return delete_master(master_id, db)
