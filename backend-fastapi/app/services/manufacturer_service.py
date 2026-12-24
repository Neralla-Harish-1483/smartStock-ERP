from sqlalchemy.orm import Session
from datetime import datetime 
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from app.utils.password import generate_password, hash_password
from app.utils.mail import (send_manufacturer_credentials)
from app.models.manufacturerModels.manufacturer_models import (ManufacturerCreateResponse,ManufacturerUpdateResponse,ManufacturerDeleteResponse,ManufacturerOnboardingRequest)
from app.databasemodels.manufacturer import (TManufacturers,TBrands,TManufacturerHistory)
from app.db_models import (TApprovalStatus,TUsers,TMasters,TMasterTypes)
from app.services.approval_status_service import get_active_approval_status


def _get_active_manufacturer_type(master_id: int, db: Session):
    return (
        db.query(TMasters)
        .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
        .filter(
            TMasters.master_id == master_id,
            TMasters.is_active.is_(True),
            TMasters.is_deleted.is_(False),
            func.lower(TMasterTypes.master_type_name) == "manufacturer type",
            TMasterTypes.is_active.is_(True),
            TMasterTypes.is_deleted.is_(False),
        )
        .first()
    )


def _get_active_location_item(master_id: int, master_type_name: str, db: Session):
    return (
        db.query(TMasters)
        .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
        .filter(
            TMasters.master_id == master_id,
            TMasters.is_active.is_(True),
            TMasters.is_deleted.is_(False),
            func.lower(TMasterTypes.master_type_name) == master_type_name.lower(),
            TMasterTypes.is_active.is_(True),
            TMasterTypes.is_deleted.is_(False),
        )
        .first()
    )


def _get_master_item(
    master_id: int | None,
    master_type_name: str,
    db: Session,
    active_only: bool = False,
):
    query = (
        db.query(TMasters)
        .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
        .filter(
            TMasters.master_id == master_id,
            func.lower(TMasterTypes.master_type_name) == master_type_name.lower(),
        )
    )
    if active_only:
        query = query.filter(
            TMasters.is_active.is_(True),
            TMasters.is_deleted.is_(False),
            TMasterTypes.is_active.is_(True),
            TMasterTypes.is_deleted.is_(False),
        )
    return query.first()


def _validate_manufacturer_master_values(
    request: ManufacturerCreateResponse | ManufacturerUpdateResponse,
    db: Session,
) -> str | None:
    master_fields = (
        ("tax_registration_type_id", "Tax Registration Type"),
        ("industry_type_id", "Industry Type"),
        ("capacity_unit_id", "Capacity Unit"),
    )
    for field_name, master_type_name in master_fields:
        if not _get_master_item(
            getattr(request, field_name),
            master_type_name,
            db,
            active_only=True,
        ):
            return f"Select an active {master_type_name} from Master Data."
    return None


def get_all_manufacturers(db: Session):

    try:

        data = (db.query(TManufacturers,TBrands,TMasters)
            .outerjoin(TBrands,
                TBrands.manufacturer_id == TManufacturers.manufacturer_id)
            .outerjoin(TMasters,
                TMasters.master_id == TManufacturers.manufacturer_type_id)

            .filter(TManufacturers.is_deleted == False,TBrands.is_deleted == False)
            .order_by(TManufacturers.manufacturer_id.desc()).all())

        manufacturers = {}

        for manufacturer, brand, manufacturer_type in data:

            # Get approval status for this manufacturer
            approval_status = (
                db.query(TApprovalStatus)
                .filter(
                    TApprovalStatus.approval_status_id ==
                    manufacturer.request_status
                )
                .first()
            )

            if manufacturer.manufacturer_id not in manufacturers:

                manufacturers[manufacturer.manufacturer_id] = {

                    "manufacturer_id":
                        manufacturer.manufacturer_id,

                    "manufacturer_code":
                        manufacturer.manufacturer_code,

                    "manufacturer_name":
                        manufacturer.manufacturer_name,

                    "manufacturer_type_id":
                        manufacturer.manufacturer_type_id,

                    "manufacturer_type":
                        manufacturer_type.master_name
                        if manufacturer_type
                        else None,

                    "business_name":
                        manufacturer.business_name,

                    "contact_person":
                        manufacturer.contact_person,

                    "status":
                        approval_status.approval_name
                        if approval_status
                        else None,

                    "brands": []
                }

            if brand and not brand.is_deleted:

                manufacturers[
                    manufacturer.manufacturer_id
                ]["brands"].append({

                    "manufacturer_brand_id":
                        brand.manufacturer_brand_id,

                    "brand_name":
                        brand.brand_name,

                    "brand_code":
                        brand.brand_code,

                    "description":
                        brand.description,

                    "logo_path":
                        brand.logo_path,

                    "website":
                        brand.website,

                    "is_active":
                        brand.is_active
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

        state = (
            db.query(TMasters)
            .filter(TMasters.master_id == manufacturer.state_id)
            .first()
        )
        country = (
            db.query(TMasters)
            .filter(TMasters.master_id == manufacturer.country_id)
            .first()
        )

        tax_registration_type = _get_master_item(
            manufacturer.tax_registration_type_id,
            "Tax Registration Type",
            db,
        )
        industry_type = _get_master_item(
            manufacturer.industry_type_id,
            "Industry Type",
            db,
        )
        manufacturer_type = (
            db.query(TMasters)
            .filter(TMasters.master_id == manufacturer.manufacturer_type_id)
            .first()
        )
        capacity_unit = _get_master_item(
            manufacturer.capacity_unit_id,
            "Capacity Unit",
            db,
        )
        status = (db.query(TApprovalStatus).filter(TApprovalStatus.approval_status_id == TManufacturers.request_status).first())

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
                "manufacturer_type_id": manufacturer.manufacturer_type_id,
                "manufacturer_type": manufacturer_type.master_name if manufacturer_type else None,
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
                "state_id": manufacturer.state_id,
                "state": state.master_name if state else None,
                "country_id": manufacturer.country_id,
                "country": country.master_name if country else None,
                "pincode": manufacturer.pincode,

                # Legal / Tax Details
                "gst_number": manufacturer.gst_number,
                "pan_number": manufacturer.pan_number,
                "tax_registration_type": (
                    tax_registration_type.master_name if tax_registration_type else None
                ),
                "business_registration_number": (
                    manufacturer.business_registration_number
                ),

                # Manufacturing Details
                "industry_type": industry_type.master_name if industry_type else None,
                "manufacturing_capability": (
                    manufacturer.manufacturing_capability
                ),
                "production_capacity": (
                    manufacturer.production_capacity
                ),
                "capacity_unit": capacity_unit.master_name if capacity_unit else None,

                # Status
                "status": status.approval_name,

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
                        "modified_date": brand.modified_date,
                        "category_id" : brand.category_id,
                        "sub_category_id" : brand.sub_category_id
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

def get_all_manufacturer_types(db: Session):
    try:
        types = (
            db.query(TMasters)
            .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
            .filter(
                func.lower(TMasterTypes.master_type_name) == "manufacturer type",
                TMasterTypes.is_active.is_(True),
                TMasterTypes.is_deleted.is_(False),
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
                "manufacturer_type_id": t.master_id,
                "manufacturer_type_name": t.master_name,
            }
            for t in types
            ]

        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def create_manufacturer(request: ManufacturerCreateResponse, db: Session):
    print("Create Manufacturer is calling")

    try:
        # Check if manufacturer already exists
        existing_manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_name == request.manufacturer_name,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if existing_manufacturer:
            return {
                "status": False,
                "message": "Manufacturer name already exists."
            }

        if not _get_active_manufacturer_type(request.manufacturer_type_id, db):
            return {
                "status": False,
                "message": "Select an active Manufacturer Type from Master Data."
            }

        master_value_error = _validate_manufacturer_master_values(request, db)
        if master_value_error:
            return {"status": False, "message": master_value_error}

        country = _get_active_location_item(request.country_id, "Country", db)
        state = _get_active_location_item(request.state_id, "State", db)
        if country is None or state is None or state.parent_master_id != country.master_id:
            return {
                "status": False,
                "message": "Select a State linked to the selected Country in Master Data."
            }

        pending_status = get_active_approval_status("Pending", db)
        if pending_status is None:
            return {
                "status": False,
                "message": "Approval status 'Pending' is not configured."
            }

        # Generate manufacturer code
        last_manufacturer = (
            db.query(TManufacturers)
            .order_by(TManufacturers.manufacturer_id.desc())
            .first()
        )

        if last_manufacturer:
            manufacturer_next_id = last_manufacturer.manufacturer_id + 1
        else:
            manufacturer_next_id = 1

        new_manufacturer_code = f"MFG-{manufacturer_next_id:05d}"

        # Create manufacturer
        new_manufacturer = TManufacturers(
            # Basic Details
            manufacturer_code=new_manufacturer_code,
            manufacturer_name=request.manufacturer_name,
            manufacturer_type_id=request.manufacturer_type_id,
            business_name=request.business_name,
            description=request.description,
            website=request.website,

            # Contact Details
            contact_person=request.contact_person,
            contact_number=request.contact_number,
            alternate_contact=request.alternate_contact,
            email=request.email,

            # Address Details
            address=request.address,
            area=request.area,
            landmark=request.landmark,
            city=request.city,
            district=request.district,
            pincode=request.pincode,

            # Country / State
            state_id=request.state_id,
            country_id=request.country_id,

            # Legal / Tax
            gst_number=request.gst_number,
            pan_number=request.pan_number,
            tax_registration_type_id=request.tax_registration_type_id,
            business_registration_number=request.business_registration_number,

            # Configuration / Master IDs
            industry_type_id=request.industry_type_id,
            capacity_unit_id=request.capacity_unit_id,

            # Manufacturing Details
            manufacturing_capability=request.manufacturing_capability,
            production_capacity=request.production_capacity,

            # Approval Status
            request_status=pending_status.approval_status_id,

            # Audit
            created_by=request.created_by,
            created_date=datetime.now(),
            modified_by=None,
            modified_date=None,
            is_deleted=False
        )

        db.add(new_manufacturer)
        db.flush()  # Get the manufacturer_id

        # ============================================================
        # PROCESS BRANDS - LOOP THROUGH THE BRANDS LIST
        # ============================================================
        created_brands = []
        
        # Get the last brand ID for code generation
        last_brand = (
            db.query(TBrands)
            .order_by(TBrands.manufacturer_brand_id.desc())
            .first()
        )
        
        brand_counter = last_brand.manufacturer_brand_id + 1 if last_brand else 1
        
        manufacturer_prefix = request.manufacturer_name[:3].upper()
        
        # Loop through each brand in the brands list
        for brand_data in request.brands:
            new_brand_code = f"BRD-{manufacturer_prefix}-{brand_counter:02d}"
            
            new_brand = TBrands(
                brand_code=new_brand_code,
                manufacturer_id=new_manufacturer.manufacturer_id,
                brand_name=brand_data.brand_name,
                category_id = brand_data.category_id,
                sub_category_id= brand_data.sub_category_id,
                description=brand_data.description,
                website = request.website,
                is_active=brand_data.status,
                is_deleted=False,
                created_by=request.created_by,
                created_date=datetime.now(),
                modified_by=None,
                modified_date=None
            )
            
            db.add(new_brand)
            db.flush()
            
            created_brands.append({
                "brand_id": new_brand.manufacturer_brand_id,
                "brand_code": new_brand.brand_code,
                "brand_name": new_brand.brand_name
            })
            
            brand_counter += 1

        # Create history record
        history = TManufacturerHistory(
            manufacturer_id=new_manufacturer.manufacturer_id,
            request_status=pending_status.approval_status_id,
            action="REQUEST_SUBMITTED",
            remarks="Manufacturer onboarding request submitted successfully.",
            action_by=request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)
        db.commit()
        db.refresh(new_manufacturer)

        return {
            "status": True,
            "message": "Manufacturer created successfully.",
            "data": {
                "manufacturer_id": new_manufacturer.manufacturer_id,
                "manufacturer_code": new_manufacturer.manufacturer_code,
                "manufacturer_name": new_manufacturer.manufacturer_name,
                "brands": created_brands,
                "request_status": new_manufacturer.request_status
            }
        }

    except Exception as e:
        db.rollback()
        print(f"Error: {str(e)}")
        return {
            "status": False,
            "message": str(e)
        }

def update_manufacturer(request: ManufacturerUpdateResponse, db: Session):
    print("Update manufacturer is calling")
    print(f"Manufacturer ID: {request.manufacturer_id}")

    try:
        # Check if manufacturer exists
        existing_manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_id == request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if not existing_manufacturer:
            return {
                "status": False,
                "message": "Manufacturer not found."
            }

        # Check if manufacturer name already exists (excluding current record)
        existing_name_check = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_name == request.manufacturer_name,
                TManufacturers.manufacturer_id != request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if existing_name_check:
            return {
                "status": False,
                "message": "Manufacturer name already exists."
            }

        if not _get_active_manufacturer_type(request.manufacturer_type_id, db):
            return {
                "status": False,
                "message": "Select an active Manufacturer Type from Master Data."
            }

        master_value_error = _validate_manufacturer_master_values(request, db)
        if master_value_error:
            return {"status": False, "message": master_value_error}

        country = _get_active_location_item(request.country_id, "Country", db)
        state = _get_active_location_item(request.state_id, "State", db)
        if country is None or state is None or state.parent_master_id != country.master_id:
            return {
                "status": False,
                "message": "Select a State linked to the selected Country in Master Data."
            }

        pending_status = get_active_approval_status("Pending", db)
        if pending_status is None:
            return {
                "status": False,
                "message": "Approval status 'Pending' is not configured."
            }

        # ============================================================
        # CHECK FOR DUPLICATE BRAND NAMES WITHIN REQUEST
        # ============================================================
        brand_names_in_request = [brand.brand_name.lower() for brand in request.brands]
        if len(brand_names_in_request) != len(set(brand_names_in_request)):
            return {
                "status": False,
                "message": "Duplicate brand names found within the request. Please use unique brand names."
            }

        # Update manufacturer details
        existing_manufacturer.manufacturer_name = request.manufacturer_name
        existing_manufacturer.manufacturer_type_id = request.manufacturer_type_id
        existing_manufacturer.business_name = request.business_name
        existing_manufacturer.description = request.description
        existing_manufacturer.website = request.website
        
        # Contact Details
        existing_manufacturer.contact_person = request.contact_person
        existing_manufacturer.contact_number = request.contact_number
        existing_manufacturer.alternate_contact = request.alternate_contact
        existing_manufacturer.email = request.email
        
        # Address Details
        existing_manufacturer.address = request.address
        existing_manufacturer.area = request.area
        existing_manufacturer.landmark = request.landmark
        existing_manufacturer.city = request.city
        existing_manufacturer.district = request.district
        existing_manufacturer.state_id = request.state_id
        existing_manufacturer.country_id = request.country_id
        existing_manufacturer.pincode = request.pincode
        
        # Legal & Tax
        existing_manufacturer.gst_number = request.gst_number
        existing_manufacturer.pan_number = request.pan_number
        existing_manufacturer.tax_registration_type_id = request.tax_registration_type_id
        existing_manufacturer.business_registration_number = request.business_registration_number
        
        # Manufacturing
        existing_manufacturer.industry_type_id = request.industry_type_id
        existing_manufacturer.manufacturing_capability = request.manufacturing_capability
        existing_manufacturer.production_capacity = request.production_capacity
        existing_manufacturer.capacity_unit_id = request.capacity_unit_id
        
        # Update status
        existing_manufacturer.request_status = pending_status.approval_status_id
        
        # Audit - Update modified fields
        existing_manufacturer.modified_by = request.created_by
        existing_manufacturer.modified_date = datetime.now()

        db.flush()

        # ============================================================
        # PROCESS BRANDS - UPDATE EXISTING OR CREATE NEW
        # ============================================================
        
        # Get existing brands for this manufacturer
        existing_brands = (
            db.query(TBrands)
            .filter(
                TBrands.manufacturer_id == request.manufacturer_id,
                TBrands.is_deleted == False
            )
            .all()
        )
        
        # Create a map of existing brand names (lowercase) to brand objects
        existing_brand_map = {brand.brand_name.lower(): brand for brand in existing_brands}
        
        # Track which brand names are being kept
        brand_names_to_keep = set()
        
        # Get the last brand ID for code generation (if we need to create new ones)
        last_brand = (
            db.query(TBrands)
            .order_by(TBrands.manufacturer_brand_id.desc())
            .first()
        )
        brand_counter = last_brand.manufacturer_brand_id + 1 if last_brand else 1
        manufacturer_prefix = request.manufacturer_name[:3].upper()
        
        updated_brands = []
        
        # Process each brand from the request
        for brand_data in request.brands:
            brand_name_lower = brand_data.brand_name.lower()
            
            if brand_name_lower in existing_brand_map:
                # UPDATE existing brand
                existing_brand = existing_brand_map[brand_name_lower]
                existing_brand.description = brand_data.description
                existing_brand.category_id = brand_data.category_id
                existing_brand.sub_category_id = brand_data.sub_category_id
                existing_brand.is_active = brand_data.status
                existing_brand.website = request.website
                existing_brand.modified_by = request.created_by
                existing_brand.modified_date = datetime.now()
                
                brand_names_to_keep.add(brand_name_lower)
                
                updated_brands.append({
                    "brand_id": existing_brand.manufacturer_brand_id,
                    "brand_code": existing_brand.brand_code,
                    "brand_name": existing_brand.brand_name,
                    "action": "updated"
                })
            else:
                # CREATE new brand
                new_brand_code = f"BRD-{manufacturer_prefix}-{brand_counter:02d}"
                
                new_brand = TBrands(
                    brand_code=new_brand_code,
                    manufacturer_id=request.manufacturer_id,
                    brand_name=brand_data.brand_name,
                    category_id=brand_data.category_id,
                    sub_category_id=brand_data.sub_category_id,
                    description=brand_data.description,
                    website=request.website,
                    is_active=brand_data.status,
                    is_deleted=False,
                    created_by=existing_manufacturer.created_by,  # Keep original creator
                    created_date=datetime.now(),
                    modified_by=request.created_by,
                    modified_date=datetime.now()
                )
                
                db.add(new_brand)
                db.flush()
                
                brand_names_to_keep.add(brand_name_lower)
                brand_counter += 1
                
                updated_brands.append({
                    "brand_id": new_brand.manufacturer_brand_id,
                    "brand_code": new_brand.brand_code,
                    "brand_name": new_brand.brand_name,
                    "action": "created"
                })

        # Soft delete brands that are NOT in the request
        for brand in existing_brands:
            if brand.brand_name.lower() not in brand_names_to_keep:
                brand.is_deleted = True
                brand.modified_by = request.created_by
                brand.modified_date = datetime.now()
                
                updated_brands.append({
                    "brand_id": brand.manufacturer_brand_id,
                    "brand_code": brand.brand_code,
                    "brand_name": brand.brand_name,
                    "action": "deleted"
                })

        # Create history record for update
        history = TManufacturerHistory(
            manufacturer_id=request.manufacturer_id,
            request_status=pending_status.approval_status_id,
            action="MANUFACTURER_UPDATED",
            remarks="Manufacturer details updated and resubmitted for approval.",
            action_by=request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)
        db.commit()
        db.refresh(existing_manufacturer)

        # Get final list of active brands
        final_brands = (
            db.query(TBrands)
            .filter(
                TBrands.manufacturer_id == request.manufacturer_id,
                TBrands.is_deleted == False
            )
            .all()
        )

        return {
            "status": True,
            "message": "Manufacturer updated successfully.",
            "data": {
                "manufacturer_id": existing_manufacturer.manufacturer_id,
                "manufacturer_code": existing_manufacturer.manufacturer_code,
                "manufacturer_name": existing_manufacturer.manufacturer_name,
                "brands": [
                    {
                        "brand_id": brand.manufacturer_brand_id,
                        "brand_code": brand.brand_code,
                        "brand_name": brand.brand_name
                    }
                    for brand in final_brands
                ],
                "request_status": existing_manufacturer.request_status,
                "modified_by": existing_manufacturer.modified_by,
                "modified_date": existing_manufacturer.modified_date
            }
        }

    except IntegrityError as e:
        db.rollback()
        if "uq_manufacturer_brand_name" in str(e):
            return {
                "status": False,
                "message": "A brand with this name already exists for this manufacturer. Please use a unique brand name."
            }
        return {
            "status": False,
            "message": f"Database integrity error: {str(e)}"
        }
    except Exception as e:
        db.rollback()
        print(f"Error: {str(e)}")
        return {
            "status": False,
            "message": str(e)
        }
    print("Update manufacturer is calling")
    print(f"Manufacturer ID: {request.manufacturer_id}")

    try:
        # Check if manufacturer exists
        existing_manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_id == request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if not existing_manufacturer:
            return {
                "status": False,
                "message": "Manufacturer not found."
            }

        # Check if manufacturer name already exists (excluding current record)
        existing_name_check = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_name == request.manufacturer_name,
                TManufacturers.manufacturer_id != request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if existing_name_check:
            return {
                "status": False,
                "message": "Manufacturer name already exists."
            }

        # Update manufacturer details
        existing_manufacturer.manufacturer_name = request.manufacturer_name
        existing_manufacturer.manufacturer_type_id = request.manufacturer_type_id
        existing_manufacturer.business_name = request.business_name
        existing_manufacturer.description = request.description
        existing_manufacturer.website = request.website
        
        # Contact Details
        existing_manufacturer.contact_person = request.contact_person
        existing_manufacturer.contact_number = request.contact_number
        existing_manufacturer.alternate_contact = request.alternate_contact
        existing_manufacturer.email = request.email
        
        # Address Details
        existing_manufacturer.address = request.address
        existing_manufacturer.area = request.area
        existing_manufacturer.landmark = request.landmark
        existing_manufacturer.city = request.city
        existing_manufacturer.district = request.district
        existing_manufacturer.state_id = request.state_id
        existing_manufacturer.country_id = request.country_id
        existing_manufacturer.pincode = request.pincode
        
        # Legal & Tax
        existing_manufacturer.gst_number = request.gst_number
        existing_manufacturer.pan_number = request.pan_number
        existing_manufacturer.tax_registration_type_id = request.tax_registration_type_id
        existing_manufacturer.business_registration_number = request.business_registration_number
        
        # Manufacturing
        existing_manufacturer.industry_type_id = request.industry_type_id
        existing_manufacturer.manufacturing_capability = request.manufacturing_capability
        existing_manufacturer.production_capacity = request.production_capacity
        existing_manufacturer.capacity_unit_id = request.capacity_unit_id
        
        # Update status
        existing_manufacturer.request_status = pending_status.approval_status_id
        
        # Audit - Update modified fields
        existing_manufacturer.modified_by = request.created_by  # Using created_by as the modifier
        existing_manufacturer.modified_date = datetime.now()

        db.flush()

        # ============================================================
        # PROCESS BRANDS - Soft delete old and add new ones
        # ============================================================
        
        # Soft delete existing brands
        db.query(TBrands).filter(
            TBrands.manufacturer_id == request.manufacturer_id,
            TBrands.is_deleted == False
        ).update({
            "is_deleted": True,
            "modified_by": request.created_by,
            "modified_date": datetime.now()
        })

        # Get the last brand ID for code generation
        last_brand = (
            db.query(TBrands)
            .order_by(TBrands.manufacturer_brand_id.desc())
            .first()
        )
        
        brand_counter = last_brand.manufacturer_brand_id + 1 if last_brand else 1
        manufacturer_prefix = request.manufacturer_name[:3].upper()
        
        updated_brands = []
        
        # Loop through each brand in the brands list
        for brand_data in request.brands:
            new_brand_code = f"BRD-{manufacturer_prefix}-{brand_counter:02d}"
            
            new_brand = TBrands(
                brand_code=new_brand_code,
                manufacturer_id=request.manufacturer_id,
                brand_name=brand_data.brand_name,
                category_id=brand_data.category_id,
                sub_category_id=brand_data.sub_category_id,
                description=brand_data.description,
                website=request.website,
                is_active=brand_data.status,
                is_deleted=False,
                created_by=existing_manufacturer.created_by,  # Keep original creator
                created_date=datetime.now(),
                modified_by=request.created_by,
                modified_date=datetime.now()
            )
            
            db.add(new_brand)
            db.flush()
            
            updated_brands.append({
                "brand_id": new_brand.manufacturer_brand_id,
                "brand_code": new_brand.brand_code,
                "brand_name": new_brand.brand_name
            })
            
            brand_counter += 1

        # Create history record for update
        history = TManufacturerHistory(
            manufacturer_id=request.manufacturer_id,
            request_status=pending_status.approval_status_id,
            action="MANUFACTURER_UPDATED",
            remarks="Manufacturer details updated and resubmitted for approval.",
            action_by=request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)
        db.commit()
        db.refresh(existing_manufacturer)

        # Get updated brands list
        updated_brands_list = (
            db.query(TBrands)
            .filter(
                TBrands.manufacturer_id == request.manufacturer_id,
                TBrands.is_deleted == False
            )
            .all()
        )

        return {
            "status": True,
            "message": "Manufacturer updated successfully.",
            "data": {
                "manufacturer_id": existing_manufacturer.manufacturer_id,
                "manufacturer_code": existing_manufacturer.manufacturer_code,
                "manufacturer_name": existing_manufacturer.manufacturer_name,
                "brands": [
                    {
                        "brand_id": brand.manufacturer_brand_id,
                        "brand_code": brand.brand_code,
                        "brand_name": brand.brand_name
                    }
                    for brand in updated_brands_list
                ],
                "request_status": existing_manufacturer.request_status,
                "modified_by": existing_manufacturer.modified_by,
                "modified_date": existing_manufacturer.modified_date
            }
        }

    except Exception as e:
        db.rollback()
        print(f"Error: {str(e)}")
        return {
            "status": False,
            "message": str(e)
        }


def delete_manufacturer(
    request: ManufacturerDeleteResponse,
    db: Session
):
    try:
        # ---------------------------------------------------------
        # 1. Find Manufacturer
        # ---------------------------------------------------------
        manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_id == request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if not manufacturer:
            return {
                "status": False,
                "message": "Manufacturer not found"
            }

        # ---------------------------------------------------------
        # 2. Soft Delete Manufacturer
        # ---------------------------------------------------------
        manufacturer.is_deleted = True
        manufacturer.is_active = False
        manufacturer.modified_by = request.modified_by
        manufacturer.modified_date = datetime.now()

        # ---------------------------------------------------------
        # 3. Soft Delete All Brands under Manufacturer
        # ---------------------------------------------------------
        brands = (
            db.query(TBrands)
            .filter(
                TBrands.manufacturer_id == request.manufacturer_id,
                TBrands.is_deleted == False
            )
            .all()
        )

        for brand in brands:
            brand.is_deleted = True
            brand.is_active = False
            brand.modified_by = request.modified_by
            brand.modified_date = datetime.now()

        # ---------------------------------------------------------
        # 4. Add Manufacturer History
        # ---------------------------------------------------------
        history = TManufacturerHistory(
            manufacturer_id=manufacturer.manufacturer_id,
            request_status=manufacturer.request_status,
            action="MANUFACTURER_DELETED",
            remarks="Manufacturer and associated brands soft deleted.",
            action_by=request.modified_by,
            action_date=datetime.now(),
            created_by=request.modified_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)

        # ---------------------------------------------------------
        # 5. Commit
        # ---------------------------------------------------------
        db.commit()

        return {
            "status": True,
            "message": "Manufacturer and associated brands deleted successfully."
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def get_all_manufacturers_for_approvals(db: Session):

    manufacturers = (db.query(TManufacturers).filter(TManufacturers.is_deleted == False).all())
    try:
        return {
            "status" : True,
            "data" : manufacturers
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def manufacturer_onboarding(
    request: ManufacturerOnboardingRequest,
    db: Session
):
    print("Manufacturer onboarding is calling")
    print(f"Manufacturer ID: {request.manufacturer_id}")

    try:
        # =========================================================
        # 1. VALIDATE MANUFACTURER
        # =========================================================
        manufacturer = (
            db.query(TManufacturers)
            .filter(
                TManufacturers.manufacturer_id == request.manufacturer_id,
                TManufacturers.is_deleted == False
            )
            .first()
        )

        if not manufacturer:
            return {
                "status": False,
                "message": "Manufacturer not found."
            }

        approved_status = get_active_approval_status("Approved", db)
        if approved_status is None:
            return {
                "status": False,
                "message": "Approval status 'Approved' is not configured."
            }

        # =========================================================
        # 2. VALIDATE EMAIL
        # =========================================================
        if not request.email:
            return {
                "status": False,
                "message": "Manufacturer email is required."
            }

        # =========================================================
        # 3. CHECK EXISTING USER
        # =========================================================
        existing_user = (
            db.query(TUsers)
            .filter(
                TUsers.username == request.email,
                TUsers.is_deleted == False
            )
            .first()
        )

        if existing_user:
            return {
                "status": False,
                "message": "User already exists with this email."
            }

        # =========================================================
        # 4. GENERATE MANUFACTURER CODE (if not exists)
        # =========================================================
        if not manufacturer.manufacturer_code:
            last_manufacturer = (
                db.query(TManufacturers)
                .order_by(TManufacturers.manufacturer_id.desc())
                .first()
            )
            next_id = last_manufacturer.manufacturer_id + 1 if last_manufacturer else 1
            manufacturer.manufacturer_code = f"MFG-{next_id:05d}"

        # =========================================================
        # 5. UPDATE MANUFACTURER DETAILS
        # =========================================================
    
        
        # Banking Details (new fields)
        manufacturer.bank_name = request.bank_name
        manufacturer.bank_branch = request.branch_name
        manufacturer.account_number = request.account_number
        manufacturer.ifsc_code = request.ifsc_code
        manufacturer.account_holder_name = request.account_holder_name

        # =========================================================
        # 6. UPDATE MANUFACTURER STATUS
        # =========================================================
        manufacturer.request_status = approved_status.approval_status_id
        manufacturer.is_active = True
        manufacturer.is_deleted = False
        
        # Audit fields
        manufacturer.modified_by = request.modified_by or request.created_by
        manufacturer.modified_date = datetime.now()

        db.flush()

        # =========================================================
        # 8. GENERATE LOGIN CREDENTIALS
        # =========================================================
        username = request.email.lower().strip()
        temporary_password = generate_password(12)
        password_hash = hash_password(temporary_password)

        # =========================================================
        # 9. CREATE MANUFACTURER USER
        # =========================================================
        # You need to define the manufacturer role ID
        MANUFACTURER_ROLE_ID = 19  # Update this with your actual role ID

        new_user = TUsers(
            username=request.email,
            password=password_hash,
            role_id=MANUFACTURER_ROLE_ID,
            firstname=request.contact_person or request.manufacturer_name,
            lastname='',
            mobilenumber=request.contact_number,
            isactive=True,
            is_deleted=False,
            created_by=request.created_by,
            createddate=datetime.now(),
            manufacturer_id = manufacturer.manufacturer_id
        )

        db.add(new_user)
        db.flush()

        # =========================================================
        # 10. CREATE HISTORY RECORD
        # =========================================================
        history = TManufacturerHistory(
            manufacturer_id=manufacturer.manufacturer_id,
            request_status=approved_status.approval_status_id,
            action="MANUFACTURER_ONBOARDED",
            remarks="Manufacturer onboarded successfully. User credentials sent.",
            action_by=request.modified_by or request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)

        # =========================================================
        # 11. SEND EMAIL WITH CREDENTIALS
        # =========================================================
        email_sent = send_manufacturer_credentials(
            email=request.email,
            username=username,
            password=temporary_password,
            manufacturer_name=request.manufacturer_name
        )

        # =========================================================
        # 12. COMMIT TRANSACTION
        # =========================================================
        db.commit()
        db.refresh(manufacturer)

        # =========================================================
        # 13. RETURN SUCCESS RESPONSE
        # =========================================================
        return {
            "status": True,
            "message": (
                "Manufacturer onboarded successfully. "
                "Login credentials have been sent to the registered email."
            ),
            "data": {
                "manufacturer_id": manufacturer.manufacturer_id,
                "manufacturer_code": manufacturer.manufacturer_code,
                "manufacturer_name": manufacturer.manufacturer_name,
                "request_status": manufacturer.request_status,
                "username": username,
                "email_sent": email_sent
            }
        }

    except Exception as e:
        db.rollback()
        print(f"Error in manufacturer onboarding: {str(e)}")
        return {
            "status": False,
            "message": str(e)
        }