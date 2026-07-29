# =============================================
# FILE: app/services/unit_service.py
# =============================================

from sqlalchemy.orm import Session
from app.db_models import TUnit
from app.models.unit_models import UnitCreate, UnitUpdate


def get_units_service(db: Session):
    print("/units GET called")
    try:
        units = db.query(TUnit).filter(TUnit.is_active == True).all()
        return {
            "status": True,
            "message": "Units fetched successfully",
            "data": units
        }
    except Exception as e:
        return {"status": False, "message": str(e)}


def get_unit_service(unit_id: int, db: Session):
    print(f"/units/{unit_id} GET called")
    try:
        unit = db.query(TUnit).filter(TUnit.unit_id == unit_id).first()
        if not unit:
            return {"status": False, "message": "Unit not found"}
        return {"status": True, "message": "Unit fetched successfully", "data": unit}
    except Exception as e:
        return {"status": False, "message": str(e)}


def create_unit_service(request: UnitCreate, db: Session):
    print("/units POST called", request)
    try:
        existing = db.query(TUnit).filter(TUnit.unit_name == request.unit_name).first()
        if existing:
            return {"status": False, "message": "Unit name already exists"}

        new_unit = TUnit(
            unit_name=request.unit_name,
            abbreviation=request.abbreviation,
            is_active=request.is_active
        )
        db.add(new_unit)
        db.commit()
        db.refresh(new_unit)

        return {"status": True, "message": "Unit created successfully", "data": new_unit}
    except Exception as e:
        db.rollback()
        return {"status": False, "message": str(e)}


def update_unit_service(unit_id: int, request: UnitUpdate, db: Session):
    print(f"/units/{unit_id} PUT called", request)
    try:
        unit = db.query(TUnit).filter(TUnit.unit_id == unit_id).first()
        if not unit:
            return {"status": False, "message": "Unit not found"}

        update_data = request.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if value is not None:
                setattr(unit, field, value)

        db.commit()
        db.refresh(unit)

        return {"status": True, "message": "Unit updated successfully", "data": unit}
    except Exception as e:
        db.rollback()
        return {"status": False, "message": str(e)}


def delete_unit_service(unit_id: int, db: Session):
    print(f"/units/{unit_id} SOFT DELETE called")
    try:
        unit = db.query(TUnit).filter(TUnit.unit_id == unit_id).first()
        if not unit:
            return {"status": False, "message": "Unit not found"}

        # SOFT DELETE: just set inactive
        unit.is_active = False
        db.commit()

        return {"status": True, "message": "Unit deactivated successfully"}
    except Exception as e:
        db.rollback()
        return {"status": False, "message": str(e)}