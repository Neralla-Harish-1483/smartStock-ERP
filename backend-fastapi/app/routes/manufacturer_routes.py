from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.env import get_db


from app.models.manufacturerModels.manufacturer_models import (ManufacturerCreateResponse,ManufacturerUpdateResponse,ManufacturerDeleteResponse,ManufacturerOnboardingRequest)
from app.services.manufacturer_service import (get_all_manufacturers,get_manu_based_on_id,get_all_manufacturer_types,create_manufacturer
,update_manufacturer,delete_manufacturer,get_all_manufacturers_for_approvals,manufacturer_onboarding)
from app.services.general import (get_all_countries,get_all_states,get_all_tax_registration_type,get_all_industry_types,get_all_capacity_units)

router = APIRouter()

@router.get("/getmanu")
def getallmanufacturers(db: Session = Depends(get_db)):
    return get_all_manufacturers(db)
@router.get("/getby/{manufacturer_id}")
def get_manu_by_id(manufacturer_id: int, db: Session = Depends(get_db)):
    return get_manu_based_on_id(manufacturer_id,db)
@router.get("/gettypes")
def getmanufacturertypes(db: Session = Depends(get_db)):
    return get_all_manufacturer_types(db)
@router.get("/getcountries")
def getallcountrie(db: Session = Depends(get_db)):
    return get_all_countries(db)
@router.get("/getstates")
def getallstates(country_id: int = Query(gt=0), db: Session = Depends(get_db)):
    return get_all_states(country_id, db)
@router.get('/gettaxregistrationtypes')
def getallregistrationtypes(db: Session = Depends(get_db)):
    return get_all_tax_registration_type(db)
@router.get("/getindustrytypes")
def getallindustrytypes(db:Session = Depends(get_db)):
    return get_all_industry_types(db)
@router.get("/getcapacityunits")
def getallcapacityunits(db: Session = Depends(get_db)):
    return get_all_capacity_units(db)
@router.post("/createmanufacturer")
def createmanufacturer(request: ManufacturerCreateResponse,db: Session = Depends(get_db)):
    return create_manufacturer(request,db)
@router.put("/updatemanufacturer")
def updatemanufacturer(request: ManufacturerUpdateResponse,db: Session = Depends(get_db)):
    return update_manufacturer(request,db)
@router.put("/deletemanufacturer")
def deletemanufacturer(request: ManufacturerDeleteResponse,db: Session = Depends(get_db)):
    return delete_manufacturer(request,db)
@router.get("/getall")
def getallmanuafacturersforapprovals(db: Session = Depends(get_db)):
    return get_all_manufacturers_for_approvals(db)
@router.put("/onboarding")
def manufactureronboarding(request: ManufacturerOnboardingRequest, db: Session = Depends(get_db)):
    return manufacturer_onboarding(request,db)
