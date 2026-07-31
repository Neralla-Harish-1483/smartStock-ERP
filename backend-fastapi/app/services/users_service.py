from sqlalchemy.orm import Session
from app.db_models import TUsers,TDepartments,TDesignations

def get_all_users(role_id: int , db: Session):

    print("get_all_users is calling from service",role_id)

    try:

        if role_id == 1:
            users = (
                db.query(TUsers)
                .order_by(TUsers.userid.asc())
                .all()
            )
        else: 
            users = (
                db.query(TUsers)
                .filter(TUsers.userid != 1)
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
