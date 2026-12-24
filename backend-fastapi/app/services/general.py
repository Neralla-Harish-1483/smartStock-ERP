from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db_models import TMasters, TMasterTypes

def get_all_countries(db: Session):
    try:
        countries_list = (
            db.query(TMasters)
            .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
            .filter(
                TMasterTypes.master_type_name.ilike("Country"),
                TMasterTypes.is_active.is_(True),
                TMasterTypes.is_deleted.is_(False),
                TMasters.is_active.is_(True),
                TMasters.is_deleted.is_(False),
            )
            .order_by(TMasters.master_name.asc())
            .all()
        )

        return {
            "status":  True,
            "data" : [
                {
                    "country_id": country.master_id,
                    "country_name": country.master_name,
                }
                for country in countries_list
            ]
        }

    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def get_all_states(country_id: int, db: Session):
    try:
        states_list = (
            db.query(TMasters)
            .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
            .filter(
                TMasterTypes.master_type_name.ilike("State"),
                TMasterTypes.is_active.is_(True),
                TMasterTypes.is_deleted.is_(False),
                TMasters.parent_master_id == country_id,
                TMasters.is_active.is_(True),
                TMasters.is_deleted.is_(False),
            )
            .order_by(TMasters.master_name.asc())
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "state_id": state.master_id,
                    "state_name": state.master_name,
                }
                for state in states_list
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def get_all_tax_registration_type(db: Session):
    tax_types = _get_active_master_values("Tax Registration Type", db)
    return {
        "status": True,
        "data": [
            {
                "tax_registration_type_id": item.master_id,
                "tax_registration_name": item.master_name,
            }
            for item in tax_types
        ],
    }

def get_all_industry_types(db: Session):
    industry_types = _get_active_master_values("Industry Type", db)
    return {
        "status": True,
        "data": [
            {
                "industry_type_id": item.master_id,
                "industry_name": item.master_name,
            }
            for item in industry_types
        ],
    }

def get_all_capacity_units(db:Session):
    capacity_units = _get_active_master_values("Capacity Unit", db)
    return {
        "status": True,
        "data": [
            {
                "capacity_unit_id": item.master_id,
                "capacity_unit_name": item.master_name,
            }
            for item in capacity_units
        ],
    }


def _get_active_master_values(master_type_name: str, db: Session):
    return (
        db.query(TMasters)
        .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
        .filter(
            func.lower(TMasterTypes.master_type_name) == master_type_name.lower(),
            TMasterTypes.is_active.is_(True),
            TMasterTypes.is_deleted.is_(False),
            TMasters.is_active.is_(True),
            TMasters.is_deleted.is_(False),
        )
        .order_by(TMasters.master_name.asc())
        .all()
    )