import re

from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db_models import TDepartments
from app.models.departmentsModels.departments import DepartmentCreate, DepartmentUpdate


def get_departments(db: Session):
    departments = (
        db.query(TDepartments)
        .filter(TDepartments.is_deleted == False)
        .order_by(TDepartments.department_id.asc())
        .all()
    )

    return {
        "status": True,
        "data": [
            {
                "department_id": department.department_id,
                "department_name": department.department_name,
                "department_code": department.department_code,
                "department_description": department.department_description,
                "is_active": department.is_active,
            }
            for department in departments
        ],
    }


def create_department(request: DepartmentCreate, db: Session):
    department_name = request.department_name.strip()
    department_code = request.department_code.strip().upper()
    department_description = (
        request.department_description.strip()
        if request.department_description
        else None
    )

    if not department_name or not department_code:
        return {
            "status": False,
            "message": "Department name and code are required.",
        }
    if not re.fullmatch(r"[A-Za-z0-9_-]+", department_code):
        return {
            "status": False,
            "message": "Department code can contain only letters, numbers, hyphens, and underscores.",
        }

    existing_department = (
        db.query(TDepartments.department_id)
        .filter(
            or_(
                TDepartments.department_name == department_name,
                TDepartments.department_code == department_code,
            )
        )
        .first()
    )
    if existing_department is not None:
        return {
            "status": False,
            "message": "A department with this name or code already exists.",
        }

    department = TDepartments(
        department_name=department_name,
        department_code=department_code,
        department_description=department_description,
        is_active=request.is_active,
    )
    db.add(department)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "A department with this name or code already exists.",
        }

    db.refresh(department)
    return {
        "status": True,
        "message": "Department created successfully.",
        "data": {
            "department_id": department.department_id,
            "department_name": department.department_name,
            "department_code": department.department_code,
            "department_description": department.department_description,
            "is_active": department.is_active,
        },
    }


def update_department(department_id: int, request: DepartmentUpdate, db: Session):
    department = (
        db.query(TDepartments)
        .filter(
            TDepartments.department_id == department_id,
            TDepartments.is_deleted == False,
        )
        .first()
    )
    if department is None:
        return {"status": False, "message": "Department not found."}

    department_name = request.department_name.strip()
    department_code = request.department_code.strip().upper()
    department_description = (
        request.department_description.strip()
        if request.department_description
        else None
    )

    if not department_name or not department_code:
        return {
            "status": False,
            "message": "Department name and code are required.",
        }
    if not re.fullmatch(r"[A-Za-z0-9_-]+", department_code):
        return {
            "status": False,
            "message": "Department code can contain only letters, numbers, hyphens, and underscores.",
        }

    duplicate = (
        db.query(TDepartments.department_id)
        .filter(
            TDepartments.department_id != department_id,
            or_(
                TDepartments.department_name == department_name,
                TDepartments.department_code == department_code,
            ),
        )
        .first()
    )
    if duplicate is not None:
        return {
            "status": False,
            "message": "A department with this name or code already exists.",
        }

    department.department_name = department_name
    department.department_code = department_code
    department.department_description = department_description
    department.is_active = request.is_active

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "A department with this name or code already exists.",
        }

    db.refresh(department)
    return {
        "status": True,
        "message": "Department updated successfully.",
        "data": {
            "department_id": department.department_id,
            "department_name": department.department_name,
            "department_code": department.department_code,
            "department_description": department.department_description,
            "is_active": department.is_active,
        },
    }


def delete_department(department_id: int, db: Session):
    department = (
        db.query(TDepartments)
        .filter(
            TDepartments.department_id == department_id,
            TDepartments.is_deleted == False,
        )
        .first()
    )
    if department is None:
        return {"status": False, "message": "Department not found."}

    department.is_deleted = True
    department.is_active = False
    db.commit()
    return {"status": True, "message": "Department deleted successfully."}
