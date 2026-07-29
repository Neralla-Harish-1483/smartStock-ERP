from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db

from app.models.warehouses.models_warehouses import(
    WarehouseResponse
)

from app.services.warehouse_service import (CreateWarehouse,GetWarehouseDetails,GenerateWarehouseUniqueCode,GetWarehouseType)

router = APIRouter()

@router.post("/createwh")
def createwarehouse(request: WarehouseResponse,db: Session = Depends(get_db)):
    return CreateWarehouse(request,db)

@router.get("/getwh")
def getWarehouseDetails(db: Session = Depends(get_db)):
    print("Get warehouse details is calling from the Router")
    return GetWarehouseDetails(db)

# This is use for the generatare new ware house code from the database 
@router.get("/getwc") 
def generateWarehouseCode(db: Session = Depends(get_db)):
    return GenerateWarehouseUniqueCode(db)

@router.get("/getwt")
def getWarehouseTypes(db: Session = Depends(get_db)):
    return GetWarehouseType(db)