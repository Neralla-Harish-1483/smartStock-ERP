from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.models.warehouses.models_warehouses import (WarehouseResponse,PincodeResponse,DeleteWarehouseResponse
,AddStaffToWarehouseRequest,StaffStatusResponse,StaffDeleteResponse)
from app.db_models import TWarehouse,TWarehouseTypes,TUsers

def CreateWarehouse(request: WarehouseResponse, db: Session):

    print("Create Warehouse API has been called")

    try:

        warehouse = TWarehouse(

            warehouse_name=request.warehouse_name,
            warehouse_code=request.warehouse_code,
            warehouse_type=request.warehouse_type,

            description=request.description,

            contact_person=request.contact_person,
            contact_number=request.contact_number,
            email=request.email,

            address_line1=request.address_line1,
            address_line2=request.address_line2,

            city=request.city,
            state=request.state,
            country=request.country,
            pincode=request.pincode,

            latitude=request.latitude,
            longitude=request.longitude,

            total_area_sqft=request.total_area_sqft,
            storage_capacity=request.storage_capacity,
            storage_unit=request.storage_unit,

            number_of_racks=request.number_of_racks,
            number_of_sections=request.number_of_sections,

            temperature_control=request.temperature_control,
            cold_storage_available=request.cold_storage_available,
            security_available=request.security_available,
            warehouse_manager_id = request.warehouse_manager_id,

            opening_date=request.opening_date,
            operating_hours=request.operating_hours,

            is_active=request.is_active,

            created_by=request.created_by,          
            modified_by=request.modified_by,
            request_status = 5          
        )

        db.add(warehouse)
        db.commit()
        db.refresh(warehouse)

        return {
            "status": True,
            "message": "Warehouse created successfully",
            "warehouse_id": warehouse.warehouse_id
        }

    except Exception as e:

        db.rollback()

        print("Create Warehouse Error :", str(e))

        return {
            "status": False,
            "message": str(e)
        }


def GetWarehouseDetails(userid: int, db: Session):

    print("Get Warehouse Details API called",userid)

    try:
        role_id = (
            db.query(TUsers.role_id)
            .filter(TUsers.userid == userid)
            .scalar()
        )

        print("Role ID :", role_id)

        if role_id in [1, 2, 3]:

            warehouses = (
                db.query(TWarehouse)
                .filter(TWarehouse.is_deleted == False)
                .all()
            )

        elif role_id == 5:

            warehouses = (
                db.query(TWarehouse)
                .filter(
                    TWarehouse.is_deleted == False,
                    TWarehouse.warehouse_manager_id == userid
                )
                .all()
            )

        else:

            return {
                "status": True,
                "message": "No warehouse assigned",
                "data": []
            }

        if not warehouses:
            return {
                "status": False,
                "message": "No warehouse records found",
                "data": []
            }

        warehouse_list = []

        for warehouse in warehouses:

            warehouse_list.append({

                "warehouse_id": warehouse.warehouse_id,
                "warehouse_name": warehouse.warehouse_name,
                "warehouse_code": warehouse.warehouse_code,
                "warehouse_type": warehouse.warehouse_type,
                "description": warehouse.description,

                "contact_person": warehouse.contact_person,
                "contact_number": warehouse.contact_number,
                "email": warehouse.email,

                "address_line1": warehouse.address_line1,
                "address_line2": warehouse.address_line2,
                "city": warehouse.city,
                "state": warehouse.state,
                "country": warehouse.country,
                "pincode": warehouse.pincode,

                "latitude": warehouse.latitude,
                "longitude": warehouse.longitude,

                "total_area_sqft": warehouse.total_area_sqft,
                "storage_capacity": warehouse.storage_capacity,
                "storage_unit": warehouse.storage_unit,

                "number_of_racks": warehouse.number_of_racks,
                "number_of_sections": warehouse.number_of_sections,

                "temperature_control": warehouse.temperature_control,
                "cold_storage_available": warehouse.cold_storage_available,
                "security_available": warehouse.security_available,

                "opening_date": warehouse.opening_date,
                "operating_hours": warehouse.operating_hours,

                "is_active": warehouse.is_active,

                "created_by": warehouse.created_by,
                "created_date": warehouse.created_date,
                "modified_by": warehouse.modified_by,
                "modified_date": warehouse.modified_date

            })

        return {
            "status": True,
            "message": "Warehouse details fetched successfully",
            "data": warehouse_list
        }

    except Exception as e:

        print("Get Warehouse Error :", str(e))

        return {
            "status": False,
            "message": str(e),
            "data": []
        }


def GenerateWarehouseUniqueCode(db: Session):

    warehouse_id = (
        db.query(TWarehouse.warehouse_id)
        .order_by(TWarehouse.warehouse_id.desc())
        .first()
    )

    if warehouse_id:
        next_id = warehouse_id[0] + 1
    else:
        next_id = 1

    return {
        "status": True,
        "uniquecode": f"WH{next_id:03d}"
    }
    
def GetWarehouseType(db: Session):
    warehouse_types = (
        db.query(
            TWarehouseTypes.warehouse_type_id,
            TWarehouseTypes.warehouse_description
        )
        .order_by(TWarehouseTypes.warehouse_type_id.asc())
        .all()
    )

    return {
        "status": True,
        "data": [
            {
                "warehouse_type_id": warehouse.warehouse_type_id,
                "warehouse_description": warehouse.warehouse_description
            }
            for warehouse in warehouse_types
        ]
    }


def CheckingExistingPincode(request: PincodeResponse, db: Session):

    print("Checking Existing Pincode Service Called")

    try:

        warehouse = (
            db.query(TWarehouse)
            .filter(TWarehouse.pincode == request.pincode)
            .first()
        )

        if warehouse:

            return {
                "status": False,
                "message": "Pincode already exists"
            }

        return {
            "status": True,
            "message": "Valid Pincode"
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e)
        }

def DeleteWarehouse(request: DeleteWarehouseResponse, db: Session):

    print("Delete Warehouse Service Called")

    try:

        warehouse = (
            db.query(TWarehouse)
            .filter(
                TWarehouse.warehouse_id == request.warehouse_id
            )
            .first()
        )

        if warehouse is None:
            return {
                "status": False,
                "message": "Warehouse not found"
            }

        warehouse.is_deleted = True

        db.add(warehouse)
        db.commit()
        db.refresh(warehouse)

        return {
            "status": True,
            "message": "Warehouse deactivated successfully"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def get_warehouse_managers(db: Session):
    print("Get Warehouse Managers Service Called")
    try:
        managers = (
            db.query(TUsers)
            .filter(TUsers.role_id == 5,TUsers.is_deleted == False,TUsers.status == True)
            .order_by(TUsers.userid.asc())
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "userid" : managers.userid,
                    "username" : managers.username,
                    "firstname" : managers.firstname,
                    "lastname" : managers.lastname,
                }
                for managers in managers
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }


def get_store_managers(db: Session):
    try:
        managers = (
            db.query(TUsers)
            .filter(
                TUsers.role_id == 12,
                TUsers.is_deleted == False,
                TUsers.status == True,
            )
            .order_by(TUsers.userid.asc())
            .all()
        )
        return {
            "status": True,
            "data": [
                {
                    "userid": manager.userid,
                    "username": manager.username,
                    "firstname": manager.firstname,
                    "lastname": manager.lastname,
                }
                for manager in managers
            ],
        }
    except Exception as e:
        return {"status": False, "message": str(e), "data": []}

def get_staff_to_warehouse(warehouse_id: int, db: Session):

    print("Get staff to warehouse service called")

    try:

        result = db.execute(
            text("SELECT * FROM public.get_warehouse_staff(:warehouse_id)"),
            {
                "warehouse_id": warehouse_id
            }
        )

        warehouse_staff = [
            dict(row._mapping)
            for row in result
        ]

        return {
            "status": True,
            "data": warehouse_staff
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e),
            "data": []
        }


def get_user_not_assigned_wh(userid: int, db: Session):
    print("Get user not assigned warehouse service is calling...")

    try:
        result = db.execute(
            text("SELECT * FROM public.get_user_not_assigned_wh(:userid)"),
            {"userid": userid}
        )

        users = [dict(row._mapping) for row in result]

        return {
            "status": True,
            "message": "Users fetched successfully",
            "data": users
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "data": []
        }
def add_staff_to_warehouse(request: AddStaffToWarehouseRequest, db: Session):
    print("add_staff_to_warehouse service is calling...")

    try:
        user = (
            db.query(TUsers)
            .filter(
                TUsers.userid == request.userid,
                TUsers.is_deleted == False
            )
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }

        # Assign warehouse
        user.warehouse_id = request.warehouse_id

        # Reporting Manager (Logged-in User)
        user.parent_user = request.modified_by

        # Update Status
        user.isactive = request.is_active

        # Audit
        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "Staff assigned to warehouse successfully"
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
def get_staff_count(warehouse_id: int, db: Session):
    print("Get staff count service is calling...")

    try:
        total_staff = (
            db.query(TUsers)
            .filter(
                TUsers.warehouse_id == warehouse_id,
                TUsers.is_deleted == False
            )
            .count()
        )

        active_staff = (
            db.query(TUsers)
            .filter(
                TUsers.warehouse_id == warehouse_id,
                TUsers.is_deleted == False,
                TUsers.isactive == True
            )
            .count()
        )

        inactive_staff = (
            db.query(TUsers)
            .filter(
                TUsers.warehouse_id == warehouse_id,
                TUsers.is_deleted == False,
                TUsers.isactive == False
            )
            .count()
        )

        return {
            "status": True,
            "data" : [{
                "warehouse_id": warehouse_id,
                "total_staff": total_staff,
                "active_staff": active_staff,
                "inactive_staff": inactive_staff
            }]
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "warehouse_id": warehouse_id,
            "total_staff": 0,
            "active_staff": 0,
            "inactive_staff": 0
        }

def toggle_staff_status(request: StaffStatusResponse, db: Session):
    print("Toggle staff status is calling")

    try:

        user = (
            db.query(TUsers)
            .filter(
                TUsers.userid == request.user_id,
                TUsers.is_deleted == False
            )
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }

        user.isactive = request.is_active
        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "Staff status updated successfully"
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
        
def delete_staff(request: StaffDeleteResponse,db:Session):
    print("Delete staff service is calling")
    try:
        user = (
            db.query(TUsers)
            .filter(
                TUsers.userid == request.user_id,
                TUsers.is_deleted == False
            )
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }

        # Mark the user as deleted
        user.is_deleted = True
        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "Staff deleted successfully"
        }
    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def get_warehouse_details_for_approvals(db:Session):
    try:
        warehouses = (
            db.query(TWarehouse)
            .filter(TWarehouse.is_deleted == False,TWarehouse.request_status == 5)
        )
        return {
            "status" : True,
            "data" : warehouses
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }