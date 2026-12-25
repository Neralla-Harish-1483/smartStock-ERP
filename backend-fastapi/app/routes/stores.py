from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.env import get_db
from app.models.storesModels.stores import (StoreRequestResponse,CreateRequestResponse,UpdateStoreRequest,DeleteStoreRequest)
from app.services.stores_service import (get_all_stores,get_all_stores_request,create_staff_request,create_store,update_store,delete_store,get_store_types,get_business_types,get_payment_options)

router = APIRouter()

@router.get("/getallstores/{userid}")
def getallstores(userid: int,db: Session = Depends(get_db)):
    return get_all_stores(userid,db)
@router.get("/getallstorerequests/{userid}")
def getallstorerequests(userid:int ,db: Session = Depends(get_db)):
    return get_all_stores_request(userid,db)
@router.get("/getst")
def getstoretypes(db: Session = Depends(get_db)):
    return get_store_types(db)
@router.get("/getbt")
def getbusinesstypes(db: Session = Depends(get_db)):
    return get_business_types(db)
@router.get("/getpo")
def getpaymentoptions(db: Session = Depends(get_db)):
    return get_payment_options(db)
@router.post("/createrequest")
def createstaffrequest(request: StoreRequestResponse,db: Session = Depends(get_db)):
    return create_staff_request(request,db)
@router.post("/createstore")
def createstore(request: CreateRequestResponse,db: Session = Depends(get_db)):
    return create_store(request,db)
@router.post("/updatestore")
def updatestore(request: UpdateStoreRequest,db: Session = Depends(get_db)):
    return update_store(request,db)
@router.post("/dstore")
def deletestore(request: DeleteStoreRequest,db: Session = Depends(get_db)):
    return delete_store(request,db)
