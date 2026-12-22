from sqlalchemy.orm import Session
from app.models.rolesModels.roles import (RoleResponse,GetRoleResponse,RoleStatusUpdate,EditRoleDetails)
from app.db_models import TRoles

def GetAllRoles(role_id: int, db: Session):

    print("Get role response is :", role_id)

    try:

        # Master User
        if role_id == 1:

            roles = (
                db.query(TRoles)
                .filter(TRoles.is_deleted == False)
                .order_by(TRoles.role_id.asc())
                .all()
                )

        # Other Users
        else:

            roles = (
                db.query(TRoles)
                .filter(TRoles.role_id != 1,TRoles.is_deleted == False)
                .order_by(TRoles.role_id.asc())
                .all()
            )

        return {

            "status": True,

            "message": "Roles fetched successfully",

            "data": roles

        }

    except Exception as e:

        return {

            "status": False,

            "message": str(e),

            "data": []

        }


def CreateRole(request: RoleResponse, db: Session):

    print("Create Role Service Called")

    try:

        # Check if role already exists
        existing_role = (
            db.query(TRoles)
            .filter(TRoles.role_name == request.role_name)
            .first()
        )

        if existing_role:
            return {
                "status": False,
                "message": "Role already exists"
            }

        role = TRoles(

            role_name=request.role_name,

            role_description=request.role_description,

            is_active=request.is_active,

            created_by=request.created_by,

            modified_by=request.modified_by,

            restrict_role=request.restrict_role

        )

        db.add(role)
        db.commit()
        db.refresh(role)

        return {

            "status": True,

            "message": "Role created successfully",

            "data": {

                "role_id": role.role_id,

                "role_name": role.role_name,

                "role_description": role.role_description,

                "is_active": role.is_active,

                "restrict_role": role.restrict_role

            }

        }

    except Exception as e:

        db.rollback()

        return {

            "status": False,

            "message": str(e)

        }

def DeleteRole(request: GetRoleResponse, db: Session):

    print("Delete Role Service Called")

    try:

        role = (
            db.query(TRoles)
            .filter(
                TRoles.role_id == request.role_id,
                TRoles.is_deleted == False
            )
            .first()
        )

        if role is None:

            return {
                "status": False,
                "message": "Role not found"
            }

        role.is_deleted = True
        role.modified_by = request.modified_by

        db.add(role)
        db.commit()
        db.refresh(role)

        return {
            "status": True,
            "message": "Role deleted successfully"
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def update_role_status(request: RoleStatusUpdate,db: Session):
    print(request)
    try:
        role = (
            db.query(TRoles)
            .filter(
                TRoles.role_id == request.role_id
            )
            .first()
        )

        if role is None:
            return {
                "status" : False
            }
        print("Before Update :", role.modified_by)
        role.modified_by = request.modified_by
        print("After Assignment :", role.modified_by)
        role.is_active = request.is_active

        db.add(role)
        db.commit()

        print("After Commit :", role.modified_by)
        db.refresh(role)
        print("After Refresh :", role.modified_by)

        return {
            "status" : True
        }
    except Exception as e:
        db.rollback()

        return {
            "status" :  False,
            "message" : str(e)
        }

def edit_role_details(request: EditRoleDetails, db: Session):

    print("Edit Role Service Called")
    print(request)

    try:

        role = (
            db.query(TRoles)
            .filter(TRoles.role_id == request.role_id)
            .first()
        )

        if role is None:
            return {
                "status": False,
                "message": "Role not found"
            }

        # Check duplicate role name (excluding current role)
        existing_role = (
            db.query(TRoles)
            .filter(
                TRoles.role_name == request.role_name,
                TRoles.role_id != request.role_id
            )
            .first()
        )

        if existing_role:
            return {
                "status": False,
                "message": "Role name already exists"
            }

        # Update fields
        role.role_name = request.role_name
        role.role_description = request.role_description
        role.is_active = request.is_active
        role.restrict_role = request.restrict_role
        role.modified_by = request.modified_by
        role.modified_date = request.modified_date

        db.commit()
        db.refresh(role)

        return {
            "status": True,
            "message": "Role updated successfully",
            "data": {
                "role_id": role.role_id,
                "role_name": role.role_name,
                "role_description": role.role_description,
                "is_active": role.is_active,
                "restrict_role": role.restrict_role,
                "modified_by": role.modified_by,
                "modified_date": role.modified_date
            }
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
def get_active_roles(db: Session):

    print("Get active roles calling from the service")

    try:

        active_roles = (
            db.query(TRoles)
            .filter(
                TRoles.is_active == True,
                TRoles.is_deleted == False,
                # TRoles.role_id.notin_([1, 2, 3,5])   # Exclude these role IDs
            )
            .order_by(TRoles.role_id.asc())
            .all()
        )

        return {
            "status": True,
            "data": [
                {
                    "role_id": role.role_id,
                    "role_name": role.role_name
                }
                for role in active_roles
            ]
        }

    except Exception as e:

        return {
            "status": False,
            "message": str(e),
            "data": []
        }