from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.approveModels.approve_models import (StatusResponse,SupplierStatusResponse,ManufacturerStatusResponse)
from app.services.approve_service import (request_status_approve,supplier_status_approve,manufacturer_status_approve)

router = APIRouter()

@router.put("/storeapprove")
def requeststatusapprove(request: StatusResponse,db: Session =  Depends(get_db)):
    return request_status_approve(request,db)
@router.put("/supplierapprove")
def requestsupplierstatusapprove(request: SupplierStatusResponse,db:Session = Depends(get_db)):
    return supplier_status_approve(request,db)
@router.put("/manufacturerapprove")
def requestmanufacturerstatusapprove(request: ManufacturerStatusResponse,db: Session = Depends(get_db)):
    return manufacturer_status_approve(request,db)