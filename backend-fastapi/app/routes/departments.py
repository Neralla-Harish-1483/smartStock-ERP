from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.departmentsModels.departments import DepartmentCreate, DepartmentUpdate
from app.services.departments_service import (
    create_department,
    delete_department,
    get_departments,
    update_department,
)

router = APIRouter()


@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    return get_departments(db)


@router.post("/departments")
def add_department(
    request: DepartmentCreate,
    db: Session = Depends(get_db),
):
    return create_department(request, db)


@router.put("/departments/{department_id}")
def edit_department(
    department_id: int,
    request: DepartmentUpdate,
    db: Session = Depends(get_db),
):
    return update_department(department_id, request, db)


@router.delete("/departments/{department_id}")
def remove_department(
    department_id: int,
    db: Session = Depends(get_db),
):
    return delete_department(department_id, db)
