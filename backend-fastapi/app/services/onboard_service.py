from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.db_models import TStoreOnboardingRequest,TSupplierRequest
from app.databasemodels.manufacturer import TManufacturers,TBrands
def onboard_request(db: Session):
    print("onboard request is calling")

    try:
        store_request = (
            db.query(TStoreOnboardingRequest)
            .filter(TStoreOnboardingRequest.request_status == "5")
            .order_by(TStoreOnboardingRequest.request_id.asc())
            .all()
        )

        supplier_request = (
            db.query(TSupplierRequest)
            .filter(TSupplierRequest.request_status == 5)
            .order_by(TSupplierRequest.supplier_request_id.desc())
            .all()
        )

        manufacturer_data = (
            db.query(TManufacturers, TBrands)
            .outerjoin(
                TBrands,
                TBrands.manufacturer_id == TManufacturers.manufacturer_id
            )
            .filter(
                TManufacturers.request_status == 5
            )
            .order_by(
                TManufacturers.manufacturer_id.desc()
            )
            .all()
        )

        manufacturers = {}

        for manufacturer, brand in manufacturer_data:

            manufacturer_id = manufacturer.manufacturer_id

            # Add manufacturer only once
            if manufacturer_id not in manufacturers:
                manufacturers[manufacturer_id] = {
                    column.name: getattr(manufacturer, column.name)
                    for column in TManufacturers.__table__.columns
                }

                # Add brands array
                manufacturers[manufacturer_id]["brands"] = []

            # Add brand under that manufacturer
            if brand:
                manufacturers[manufacturer_id]["brands"].append({
                    column.name: getattr(brand, column.name)
                    for column in TBrands.__table__.columns
                })

        manufacturer_request = list(manufacturers.values())

        return {
            "status": True,
            "store_request": store_request,
            "supplier_request": supplier_request,
            "manufacturer_request": manufacturer_request
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
            "data": []
        }
