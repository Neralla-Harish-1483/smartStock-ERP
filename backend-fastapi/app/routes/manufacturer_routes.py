from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.env import get_db

from app.services.manufacturer_service import (get_all_manufacturers,get_manu_based_on_id)

router = APIRouter()

@router.get("/getmanu")
def getallmanufacturers(db: Session = Depends(get_db)):
    return get_all_manufacturers(db)

@router.get("/getby/{manufacturer_id}")
def get_manu_by_id(manufacturer_id: int, db: Session = Depends(get_db)):
    return get_manu_based_on_id(manufacturer_id,db)