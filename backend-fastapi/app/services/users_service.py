from sqlalchemy.orm import Session
from app.db_models import TUsers,TDepartments,TDesignations,TRoles,TWarehouse
from app.models.usersModels.users import UserResponse,ToggleStatus,DeleteResponse
import bcrypt
from datetime import datetime
from sqlalchemy import or_,text

def get_all_users(role_id: int, db: Session):
    print(TUsers.__table__.schema)

    print("get_all_users is calling from service", role_id)

    try:

        # Master
        if role_id == 1:

            users = (
                db.query(TUsers)
                .filter(TUsers.is_deleted == False)
                .order_by(TUsers.userid.asc())
                .all()
            )

        # Role ID = 5
        elif role_id == 5:

            parent_users = (
                db.query(TUsers.userid)
                .filter(
                    TUsers.role_id == 5,
                    TUsers.parent_user.is_(None)
                )
                .subquery()
            )

            users = (
        db.query(TUsers)
        .filter(
            or_(
                TUsers.parent_user.in_(parent_users),
                TUsers.created_by.in_(parent_users)
            ),
            TUsers.is_deleted == False
        )
        .order_by(TUsers.userid.asc())
        .all()
    )

        # Other Roles
        else:

            users = (
                db.query(TUsers)
                .filter(
                    TUsers.userid != 1,
                    TUsers.is_deleted == False
                )
                .order_by(TUsers.userid.asc())
                .all()
            )

        return {
            "status": True,
            "data": users
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e),
            "data": []
        }

def generate_unique_role(db: Session):
    role_id = (
        db.query(TUsers.userid)
        .order_by(TUsers.userid.desc())
        .first()
    )
    if role_id:
        next_id =role_id[0] + 1
    else:
        next_id = 1
    return {
        "status" : True,
        "uniquecode" : f"SS-ERP-{next_id:03d}"
    }
def get_all_departments(db: Session):
    print("Get all departments is calling from the service")

    try:
        departments = (
            db.query(TDepartments)
            .filter(
                TDepartments.is_active == True,
                TDepartments.is_deleted == False
            )
            .order_by(TDepartments.department_id.asc())
            .all()
            
        )
        return {
            "status" : True,
            "data" : [
                {
                    "department_id" : dept.department_id,
                    "department_name" : dept.department_name
                }
                for dept in departments
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e),
            "data" : []
        }
        
def get_all_designations(db: Session):
    print("Get all designations is calling from the services")
    try: 
        designations = (
            db.query(TDesignations)
            .filter(
                TDesignations.is_active == True,
                TDesignations.is_deleted == False
            )
            .order_by(TDesignations.designation_id.asc())
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "designation_id" : designate.designation_id,
                    "designation_name" : designate.designation_name
                }
                for designate in designations
            ]
        }
    except Exeption as e:
        return {
            "status" : False,
            "message" : str(e),
            "data" : []
        }

def create_user(request: UserResponse, db: Session):
    print("Create User Service Called")

    try:
        # Check Existing Email
        existing_user = (
            db.query(TUsers)
            .filter(TUsers.username == request.username)
            .first()
        )

        if existing_user:
            return {
                "status": False,
                "message": "Email already exists"
            }

        # Check Existing Employee Code
        employee = (
            db.query(TUsers)
            .filter(TUsers.employee_code == request.employee_code)
            .first()
        )

        if employee:
            return {
                "status": False,
                "message": "Employee Code already exists"
            }


        # ✅ Get Warehouse ID based on logged-in user
        warehouse = (
            db.query(TWarehouse)
            .filter(
                TWarehouse.warehouse_manager_id == request.created_by
            )
            .first()
        )

        warehouse_id = None

        if warehouse:
            warehouse_id = warehouse.warehouse_id


        # Password Logic
        if request.password and request.password.strip():
            password_to_hash = request.password
        else:
            password_to_hash = "Test@123"


        hashed_password = bcrypt.hashpw(
            password_to_hash.encode(),
            bcrypt.gensalt()
        ).decode()


        # Create User
        user = TUsers(
            employee_code=request.employee_code,
            username=request.username,
            firstname=request.firstname,
            lastname=request.lastname,
            mobilenumber=request.mobilenumber,
            password=hashed_password,
            role_id=request.role_id,
            designation_id=request.designation,
            department_id=request.department,
            parent_user=request.parent_user,
            profile_image=request.profile_image,
            date_of_joining=request.date_of_joining,
            status=request.status,
            isactive=request.isactive,
            restrict_user=request.restrict_user,
            account_locked=request.account_locked,
            email_verified=request.email_verified,
            remarks=request.remarks,
            created_by=request.created_by,
            createddate=datetime.now(),

            # ✅ Assign warehouse
            warehouse_id=warehouse_id
        )


        db.add(user)
        db.commit()
        db.refresh(user)


        return {
            "status": True,
            "message": "User Created Successfully",
            "userid": user.userid,
            "warehouse_id": warehouse_id
        }


    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }

def update_user(request: UserResponse, db: Session):

    print("Update User Service Called")

    try:

        user = (
            db.query(TUsers)
            .filter(TUsers.userid == request.userid)
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }

        # Check duplicate email
        existing_email = (
            db.query(TUsers)
            .filter(
                TUsers.username == request.username,
                TUsers.userid != request.userid
            )
            .first()
        )

        if existing_email:
            return {
                "status": False,
                "message": "Email already exists"
            }

        # Check duplicate employee code
        existing_code = (
            db.query(TUsers)
            .filter(
                TUsers.employee_code == request.employee_code,
                TUsers.userid != request.userid
            )
            .first()
        )

        if existing_code:
            return {
                "status": False,
                "message": "Employee Code already exists"
            }

        # Get role name
        role = (
            db.query(TRoles)
            .filter(TRoles.role_id == request.role_id)
            .first()
        )

        if role is None:
            return {
                "status": False,
                "message": "Invalid Role"
            }

        # Update password only if provided
        if request.password and request.password.strip():

            hashed_password = bcrypt.hashpw(
                request.password.encode(),
                bcrypt.gensalt()
            ).decode()

            user.password = hashed_password

        # Update details
        user.employee_code = request.employee_code
        user.username = request.username
        user.firstname = request.firstname
        user.lastname = request.lastname
        user.mobilenumber = request.mobilenumber

        user.role = role.role_name
        user.role_id = request.role_id

        user.department_id = request.department
        user.designation_id = request.designation

        user.parent_user = request.parent_user
        user.profile_image = request.profile_image
        user.date_of_joining = request.date_of_joining

        user.status = request.status
        user.isactive = request.isactive
        user.restrict_user = request.restrict_user
        user.account_locked = request.account_locked
        user.email_verified = request.email_verified

        user.remarks = request.remarks

        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "User Updated Successfully"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
        
def toggle_user(request: ToggleStatus, db: Session):

    print("Toggle status is calling from the service")

    try:

        user = (
            db.query(TUsers)
            .filter(TUsers.userid == request.userid)
            .first()
        )

        if user is None:
            return {
                "status": False,
                "message": "User not found"
            }

        user.status = request.status
        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": f"User {'Activated' if request.status else 'Deactivated'} Successfully"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def delete_user(request: DeleteResponse, db: Session):

    print("Delete User Service Called")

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

        # Soft Delete
        user.is_deleted = True
        user.modified_by = request.modified_by
        user.modifieddate = datetime.now()

        db.commit()
        db.refresh(user)

        return {
            "status": True,
            "message": "User deleted successfully"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }


def get_reporting_user(userid: int, db: Session):
    print("Get Reporting user service is calling...")

    try:
        result = db.execute(
            text("SELECT * FROM public.get_reporting_users(:userid)"),
            {"userid": userid}
        )

        users = [dict(row._mapping) for row in result]

        return {
            "status": True,
            "message": "Reporting users fetched successfully",
            "data": users
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "data": []
        }
