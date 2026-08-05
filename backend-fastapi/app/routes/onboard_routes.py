from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.services.onboard_service import (onboard_request)
router = APIRouter()

@router.get("/onboardreq")
def onboardrequest(db: Session = Depends(get_db)):
    return onboard_request(db)

    