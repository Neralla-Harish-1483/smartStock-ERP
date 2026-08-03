from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.env import get_db
from app.services.stores_service import get_all_stores
router = APIRouter()
@router.get("/getallstores")
def getallstores(db: Session = Depends(get_db)):
    return get_all_stores(db)