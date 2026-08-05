from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.models.approveModels.approve_models import (StatusResponse)
from app.db_models import TStoreOnboardingRequest

def request_status_approve(request: StatusResponse, db: Session):
    print("Request Status Approve is calling:", request)

    try:

        store_request = (
            db.query(TStoreOnboardingRequest)
            .filter(
                TStoreOnboardingRequest.request_id == request.request_id,
                TStoreOnboardingRequest.is_deleted == False
            )
            .first()
        )

        if not store_request:
            return {
                "status": False,
                "message": "Request not found"
            }

        store_request.request_status = request.request_status
        store_request.modified_by = request.modified_by
        store_request.modified_date = request.modified_date

        db.commit()
        db.refresh(store_request)

        return {
            "status": True,
            "message": "Request status updated successfully",
            "data": {
                "request_id": store_request.request_id,
                "request_status": store_request.request_status
            }
        }

    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }