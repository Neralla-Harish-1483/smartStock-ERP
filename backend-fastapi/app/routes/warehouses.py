from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db

from app.models.warehouses.models_warehouses import(
    WarehouseResponse,PincodeResponse,DeleteWarehouseResponse,AddStaffToWarehouseRequest,StaffStatusResponse,StaffDeleteResponse
)

from app.services.warehouse_service import (CreateWarehouse,GetWarehouseDetails,GenerateWarehouseUniqueCode
,GetWarehouseType,CheckingExistingPincode,DeleteWarehouse,get_warehouse_managers,get_staff_to_warehouse,get_user_not_assigned_wh
,add_staff_to_warehouse,get_staff_count,toggle_staff_status,delete_staff,get_warehouse_details_for_approvals,get_store_managers)

router = APIRouter()

@router.post("/createwh")
def createwarehouse(request: WarehouseResponse,db: Session = Depends(get_db)):
    return CreateWarehouse(request,db)

@router.get("/getwh/{userid}")
def getWarehouseDetails(userid: int, db: Session = Depends(get_db)):
    print("Get warehouse details is calling from the Router")
    return GetWarehouseDetails(userid, db)

# This is use for the generatare new ware house code from the database 
@router.get("/getwc") 
def generateWarehouseCode(db: Session = Depends(get_db)):
    return GenerateWarehouseUniqueCode(db)

@router.get("/getwt")
def getWarehouseTypes(db: Session = Depends(get_db)):
    return GetWarehouseType(db)

@router.post("/existpc")
def checkExistingPincode(request: PincodeResponse,db: Session = Depends(get_db)):
    return CheckingExistingPincode(request,db)

@router.post("/dwh")
def deleteWarehouse(request: DeleteWarehouseResponse, db: Session = Depends(get_db)):
    return DeleteWarehouse(request,db)
@router.get("/wm")
def getWarehouseManagers(db: Session = Depends(get_db)):
    return get_warehouse_managers(db)
    
@router.get("/sm")
def getStoreManagers(db: Session = Depends(get_db)):
    return get_store_managers(db)

@router.get("/getstaff/{warehouse_id}")
def getStaffToWarehouse(warehouse_id: int, db: Session = Depends(get_db)):
    return get_staff_to_warehouse(warehouse_id, db)
@router.get("/getusernotassignedwh/{userid}")
def getusernotassignedwh(userid:int,db: Session = Depends(get_db)):
    return get_user_not_assigned_wh(userid, db)
@router.put("/addstafftowh")
def addStaffToWarehouse(request:AddStaffToWarehouseRequest,db: Session = Depends(get_db)):
    return add_staff_to_warehouse(request, db)
@router.get("/getstaffcount/{warehouse_id}")
def getStaffCount(warehouse_id: int, db: Session = Depends(get_db)):
    return get_staff_count(warehouse_id, db)
    
@router.put("/toggle")
def toggleStaffStatus(request: StaffStatusResponse,db: Session = Depends(get_db)):
    return toggle_staff_status(request,db)
@router.put("/deletestaff")
def deleteStaff(request: StaffDeleteResponse,db: Session = Depends(get_db)):
    return delete_staff(request,db)
@router.get("/getwhapprovals")
def getwarehousesforapprovals(db: Session = Depends(get_db)):
    return get_warehouse_details_for_approvals(db)