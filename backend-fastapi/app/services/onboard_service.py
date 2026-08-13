from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.db_models import TStoreOnboardingRequest,TSupplierRequest

def onboard_request(db: Session):
    print("onboard request is calling")

    try:

        store_request = (
            db.query(TStoreOnboardingRequest)
            .filter(TStoreOnboardingRequest.request_status == 5)
            .order_by(TStoreOnboardingRequest.request_id.asc())
            .all()
        )

        supplier_request = (
            db.query(TSupplierRequest)
            .filter(TSupplierRequest.request_status == 5)
            .order_by(TSupplierRequest.supplier_request_id.desc())
            .all()
        )


        return {
            "status": True,
            "store_request": store_request,
            "supplier_request": supplier_request
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "data": []
        }