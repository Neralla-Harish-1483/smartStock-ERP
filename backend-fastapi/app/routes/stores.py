from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.env import get_db
from app.models.storesModels.stores import (StoreRequestResponse,CreateRequestResponse)
from app.services.stores_service import (get_all_stores,get_all_stores_request,create_staff_request,create_store)

router = APIRouter()

@router.get("/getallstores/{userid}")
def getallstores(userid: int,db: Session = Depends(get_db)):
    return get_all_stores(userid,db)
@router.get("/getallstorerequests/{userid}")
def getallstorerequests(userid:int ,db: Session = Depends(get_db)):
    return get_all_stores_request(userid,db)
@router.post("/createrequest")
def createstaffrequest(request: StoreRequestResponse,db: Session = Depends(get_db)):
    return create_staff_request(request,db)
@router.post("/createstore")
def createstore(request: CreateRequestResponse,db: Session = Depends(get_db)):
    return create_store(request,db)


