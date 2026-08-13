from sqlalchemy.orm import Session
from datetime import datetime 

from app.databasemodels.manufacturer import (TManufacturers,TBrands)

def get_all_manufacturers(db: Session):

    try:

        data = (
            db.query(TManufacturers, TBrands)
            .outerjoin(
                TBrands,
                TBrands.manufacturer_id == TManufacturers.manufacturer_id
            )
            .filter(
                TManufacturers.is_deleted == False,
                TBrands.is_deleted == False
            )
            .all()
        )

        manufacturers = {}

        for manufacturer, brand in data:

            if manufacturer.manufacturer_id not in manufacturers:

                manufacturers[manufacturer.manufacturer_id] = {
                    "manufacturer_id": manufacturer.manufacturer_id,
                    "manufacturer_code": manufacturer.manufacturer_code,
                    "manufacturer_name": manufacturer.manufacturer_name,
                    "manufacturer_type": manufacturer.manufacturer_type,
                    "business_name": manufacturer.business_name,
                    "contact_person": manufacturer.contact_person,
                    "status": manufacturer.status,
                    "brands": []
                }

            if brand:

                manufacturers[
                    manufacturer.manufacturer_id
                ]["brands"].append({
                    "manufacturer_brand_id": brand.manufacturer_brand_id,
                    "brand_name": brand.brand_name,
                })

        return {
            "status": True,
            "data": list(manufacturers.values())
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e)
        }

def get_manu_based_on_id(manufacturer_id: int, db: Session):

    try:

        manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_id == manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if not manufacturer:
            return {
                "status": False,
                "message": "Manufacturer not found"
            }

        brands = (
            db.query(TBrands)
            .filter(
                TBrands.manufacturer_id == manufacturer_id,
                TBrands.is_deleted == False
            )
            .all()
        )

        return {
            "status": True,
            "data": {
                # Manufacturer Details
                "manufacturer_id": manufacturer.manufacturer_id,
                "manufacturer_code": manufacturer.manufacturer_code,
                "manufacturer_name": manufacturer.manufacturer_name,
                "manufacturer_type": manufacturer.manufacturer_type,
                "business_name": manufacturer.business_name,
                "description": manufacturer.description,
                "website": manufacturer.website,

                # Contact Details
                "contact_person": manufacturer.contact_person,
                "contact_number": manufacturer.contact_number,
                "alternate_contact": manufacturer.alternate_contact,
                "email": manufacturer.email,

                # Address Details
                "address": manufacturer.address,
                "area": manufacturer.area,
                "landmark": manufacturer.landmark,
                "city": manufacturer.city,
                "district": manufacturer.district,
                "state": manufacturer.state,
                "country": manufacturer.country,
                "pincode": manufacturer.pincode,

                # Legal / Tax Details
                "gst_number": manufacturer.gst_number,
                "pan_number": manufacturer.pan_number,
                "tax_registration_type": manufacturer.tax_registration_type,
                "business_registration_number": (
                    manufacturer.business_registration_number
                ),

                # Manufacturing Details
                "industry_type": manufacturer.industry_type,
                "manufacturing_capability": (
                    manufacturer.manufacturing_capability
                ),
                "production_capacity": (
                    manufacturer.production_capacity
                ),
                "capacity_unit": manufacturer.capacity_unit,

                # Status
                "status": manufacturer.status,

                # Audit
                "created_by": manufacturer.created_by,
                "created_date": manufacturer.created_date,
                "modified_by": manufacturer.modified_by,
                "modified_date": manufacturer.modified_date,

                # Brands
                "brands": [
                    {
                        "manufacturer_brand_id": brand.manufacturer_brand_id,
                        "manufacturer_id": brand.manufacturer_id,
                        "brand_code": brand.brand_code,
                        "brand_name": brand.brand_name,
                        "description": brand.description,
                        "logo_path": brand.logo_path,
                        "website": brand.website,
                        "is_active": brand.is_active,
                        "created_by": brand.created_by,
                        "created_date": brand.created_date,
                        "modified_by": brand.modified_by,
                        "modified_date": brand.modified_date
                    }
                    for brand in brands
                ]
            }
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e)
        }