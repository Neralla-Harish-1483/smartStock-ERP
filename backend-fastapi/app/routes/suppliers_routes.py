from fastapi import APIRouter , Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.env import get_db
from app.models.suppliersModels.suppliers_models import (SuppliersCreateResponse,SupplierRequestResponse)
from app.services.suppliers_service import (get_all_suppliers,create_supplier_request,get_all_suppliers_request,create_supplier)
router = APIRouter()

@router.get("/getsuppliers")
def getallsuppliers(db: Session = Depends(get_db)):
    return get_all_suppliers(db)
@router.post("/request")
def supplierrequest(request: SupplierRequestResponse,db: Session = Depends(get_db)):
    return create_supplier_request(request,db)
@router.get("/supplierrequests/{userid}")
def getsupplierrequests(userid: int,db: Session = Depends(get_db)):
    return get_all_suppliers_request(userid,db)
@router.post("/createsupplier")
def createsupplier(request: SuppliersCreateResponse,db: Session = Depends(get_db)):
    return create_supplier(request,db)