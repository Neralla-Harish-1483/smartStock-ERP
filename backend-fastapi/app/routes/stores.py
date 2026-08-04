from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.env import get_db
from app.models.storesModels.stores import (StoreRequestResponse)
from app.services.stores_service import (get_all_stores,get_all_stores_request,create_staff_request)

router = APIRouter()

@router.get("/getallstores")
def getallstores(db: Session = Depends(get_db)):
    return get_all_stores(db)
@router.get("/getallstorerequests")
def getallstorerequests(db: Session = Depends(get_db)):
    return get_all_stores_request(db)
@router.post("/createrequest")
def createstaffrequest(request: StoreRequestResponse,db: Session = Depends(get_db)):
    return create_staff_request(request,db)