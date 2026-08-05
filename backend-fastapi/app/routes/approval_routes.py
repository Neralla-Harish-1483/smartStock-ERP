from fastapi import APIRouter,Depends
from sqlalchemy.orm import Session

from app.env import get_db
from app.models.approveModels.approve_models import (StatusResponse)
from app.services.approve_service import (request_status_approve)

router = APIRouter()

@router.put("/storeapprove")
def requeststatusapprove(request: StatusResponse,db: Session =  Depends(get_db)):
    return request_status_approve(request,db)