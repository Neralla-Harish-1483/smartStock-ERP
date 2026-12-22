import re

from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db_models import TDesignations
from app.models.designationsModels.designations import DesignationCreate, DesignationUpdate


def get_designations(db: Session):
    designations = (
        db.query(TDesignations)
        .filter(TDesignations.is_deleted == False)
        .order_by(TDesignations.designation_id.asc())
        .all()
    )

    return {
        "status": True,
        "data": [
            {
                "designation_id": designation.designation_id,
                "designation_name": designation.designation_name,
                "designation_code": designation.designation_code,
                "designation_description": designation.designation_description,
                "is_active": designation.is_active,
            }
            for designation in designations
        ],
    }


def create_designation(request: DesignationCreate, db: Session):
    designation_name = request.designation_name.strip()
    designation_code = request.designation_code.strip().upper()
    designation_description = (
        request.designation_description.strip()
        if request.designation_description
        else None
    )

    if not designation_name or not designation_code:
        return {
            "status": False,
            "message": "Designation name and code are required.",
        }
    if not re.fullmatch(r"[A-Za-z0-9_-]+", designation_code):
        return {
            "status": False,
            "message": "Designation code can contain only letters, numbers, hyphens, and underscores.",
        }

    existing_designation = (
        db.query(TDesignations.designation_id)
        .filter(
            or_(
                TDesignations.designation_name == designation_name,
                TDesignations.designation_code == designation_code,
            )
        )
        .first()
    )
    if existing_designation is not None:
        return {
            "status": False,
            "message": "A designation with this name or code already exists.",
        }

    designation = TDesignations(
        designation_name=designation_name,
        designation_code=designation_code,
        designation_description=designation_description,
        is_active=request.is_active,
    )
    db.add(designation)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "A designation with this name or code already exists.",
        }

    db.refresh(designation)
    return {
        "status": True,
        "message": "Designation created successfully.",
        "data": {
            "designation_id": designation.designation_id,
            "designation_name": designation.designation_name,
            "designation_code": designation.designation_code,
            "designation_description": designation.designation_description,
            "is_active": designation.is_active,
        },
    }


def update_designation(designation_id: int, request: DesignationUpdate, db: Session):
    designation = (
        db.query(TDesignations)
        .filter(
            TDesignations.designation_id == designation_id,
            TDesignations.is_deleted == False,
        )
        .first()
    )
    if designation is None:
        return {"status": False, "message": "Designation not found."}

    designation_name = request.designation_name.strip()
    designation_code = request.designation_code.strip().upper()
    designation_description = (
        request.designation_description.strip()
        if request.designation_description
        else None
    )

    if not designation_name or not designation_code:
        return {
            "status": False,
            "message": "Designation name and code are required.",
        }
    if not re.fullmatch(r"[A-Za-z0-9_-]+", designation_code):
        return {
            "status": False,
            "message": "Designation code can contain only letters, numbers, hyphens, and underscores.",
        }

    duplicate = (
        db.query(TDesignations.designation_id)
        .filter(
            TDesignations.designation_id != designation_id,
            or_(
                TDesignations.designation_name == designation_name,
                TDesignations.designation_code == designation_code,
            ),
        )
        .first()
    )
    if duplicate is not None:
        return {
            "status": False,
            "message": "A designation with this name or code already exists.",
        }

    designation.designation_name = designation_name
    designation.designation_code = designation_code
    designation.designation_description = designation_description
    designation.is_active = request.is_active

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "A designation with this name or code already exists.",
        }

    db.refresh(designation)
    return {
        "status": True,
        "message": "Designation updated successfully.",
        "data": {
            "designation_id": designation.designation_id,
            "designation_name": designation.designation_name,
            "designation_code": designation.designation_code,
            "designation_description": designation.designation_description,
            "is_active": designation.is_active,
        },
    }


def delete_designation(designation_id: int, db: Session):
    designation = (
        db.query(TDesignations)
        .filter(
            TDesignations.designation_id == designation_id,
            TDesignations.is_deleted == False,
        )
        .first()
    )
    if designation is None:
        return {"status": False, "message": "Designation not found."}

    designation.is_deleted = True
    designation.is_active = False
    db.commit()
    return {"status": True, "message": "Designation deleted successfully."}
