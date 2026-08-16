from sqlalchemy.orm import Session
from datetime import datetime

from app.databasemodels.general import (TCountries,TStates,TTaxRegistrationTypes,TCapacityUnits,TIndustryTypes)

def get_all_countries(db: Session):
    try:
        countries_list = (db.query(TCountries).filter(TCountries.is_deleted == False).order_by(TCountries.country_id).all())
        return {
            "status":  True,
            "data" : [
                {
                    "country_id" : c.country_id,
                    "country_name" : c.country_name
                }
                for c in countries_list
            ]
        }

    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def get_all_states(db: Session):
    try:
        states_list = (db.query(TStates).filter(TStates.is_deleted == False).order_by(TStates.state_id).all())
        return {
            "status" : True,
            "data" : [
                {
                    "state_id" : s.state_id,
                    "state_name" : s.state_name
                }
                for s in states_list
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def get_all_tax_registration_type(db: Session):
    try:
        tax_list = (db.query(TTaxRegistrationTypes).filter(TTaxRegistrationTypes.is_deleted==False).order_by(TTaxRegistrationTypes.tax_registration_type_id).all())
        return {
            "status" : True,
            "data" : [
                {
                    "tax_registration_type_id" : t.tax_registration_type_id,
                    "tax_registration_name" : t.tax_registration_name
                }
                for t in tax_list
            ]
        }
    except Exception as e:
        return {
            "status": False,
            "message" : str(e)
        }

def get_all_industry_types(db: Session):
    try:
        industry_types = (db.query(TIndustryTypes).filter(TIndustryTypes.is_deleted == False).order_by(TIndustryTypes.industry_type_id).all())
        return {
            "status" : True,
            "data" : [
                {
                    "industry_type_id" : i.industry_type_id,
                    "industry_name" : i.industry_name
                }
                for i in industry_types
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def get_all_capacity_units(db:Session):
    try:
        capacity_units = (db.query(TCapacityUnits).filter(TCapacityUnits.is_deleted == False).order_by(TCapacityUnits.capacity_unit_id).all())
        return {
            "status": True,
            "data" : [
                {
                    "capacity_unit_id" : i.capacity_unit_id,
                    "capacity_unit_name" : i.capacity_unit_name
                }
                for i in capacity_units
            ]

        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }