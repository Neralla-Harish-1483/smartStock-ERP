from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db

from app.models.rolesModels.roles import (RoleResponse,GetRoleResponse,RoleStatusUpdate,EditRoleDetails)
from app.services.roles_service import (GetAllRoles,CreateRole,DeleteRole,update_role_status,edit_role_details,get_active_roles)

router = APIRouter()

@router.get("/allr/{role_id}")
def getAllRoles(role_id: int, db: Session = Depends(get_db)):
    return GetAllRoles(role_id,db)
@router.post("/addr")
def createRole(request:RoleResponse, db: Session = Depends(get_db)):
    return CreateRole(request, db)
@router.post("/delr")
def deleteRole(request:GetRoleResponse,db: Session = Depends(get_db)):
    print("Delete role is calling from the route")
    return DeleteRole(request,db)
@router.post("/ru")
def roleStatusUpdate(request: RoleStatusUpdate,db: Session = Depends(get_db)):
    return update_role_status(request,db)
@router.post("/ur")
def editRoleDetails(request: EditRoleDetails,db:Session = Depends(get_db)):
    return edit_role_details(request,db)
@router.get("/getactiveroles")
def getactivateroles(db:Session = Depends(get_db)):
    return get_active_roles(db)
