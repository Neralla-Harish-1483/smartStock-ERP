from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db
# models
from app.models.usersModels.users import (UserResponse,UpdateUserRequest,ToggleStatus,DeleteResponse)
# services
from app.services.users_service import (get_all_users,generate_unique_role,get_all_departments,get_all_designations,create_user,update_user
,toggle_user,delete_user,get_reporting_user)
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
@router.post("/cu")
def createuser(request: UserResponse,db: Session = Depends(get_db)):
    return create_user(request,db)
@router.put("/uu")
def updateuser(request: UpdateUserRequest,db: Session = Depends(get_db)):
    return update_user(request,db)
@router.put("/toggle")
def toggleuser(request: ToggleStatus,db: Session = Depends(get_db)):
    return toggle_user(request,db)
@router.put("/du")
def deleteuser(request: DeleteResponse,db: Session = Depends(get_db)):
    return delete_user(request,db)
@router.get("/getuserbyid/{userid}")
def getreportinguser(userid:int,db: Session = Depends(get_db)):
    return get_reporting_user(userid, db)
