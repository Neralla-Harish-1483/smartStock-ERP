from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.db_models import TStoreOnboardingRequest

def onboard_request(db: Session):
    print("onboard request is calling")

    try:

        requests = (
            db.query(TStoreOnboardingRequest)
            .filter(TStoreOnboardingRequest.request_status == 5)
            .order_by(TStoreOnboardingRequest.request_id.asc())
            .all()
        )

        return {
            "status": True,
            "data": requests
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "data": []
        }