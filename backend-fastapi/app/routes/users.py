from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db
# services
from app.services.users_service import (get_all_users,generate_unique_role,get_all_departments,get_all_designations)
router = APIRouter()

@router.get("/users/{role_id}")
def getUsers(role_id: int,db:Session = Depends(get_db)):
    return get_all_users(role_id,db)
@router.get("/genuc")
def generateUniqueCode(db:Session = Depends(get_db)):
    return generate_unique_role(db)
@router.get("/getd")
def getalldepartments(db:Session = Depends(get_db)):
    return get_all_departments(db)
@router.get("/getdesignations")
def getalldesignations(db: Session =  Depends(get_db)):
    return get_all_designations(db)

