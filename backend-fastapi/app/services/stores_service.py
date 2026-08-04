from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.models.storesModels.stores import StoreRequestResponse
from app.db_models import TStores,TStoreOnboardingRequest

def get_all_stores(db: Session):
    print("Fetching all stores from the database...")

    stores = (
        db.query(TStores)
        .all()
    )
    return {
        "status" : "true",
        "data" : stores
    }
def get_all_stores_request(db: Session):
    print("get all store request is calling")

    store_request = (
        db.query(TStoreOnboardingRequest)
        .all()
    )
    return {
        "status" : True,
        "data" : store_request
    }

def create_staff_request(request: StoreRequestResponse, db: Session):
    print("Create staff request is calling")

    try:

        # Check duplicate request
        existing_request = (
            db.query(TStoreOnboardingRequest)
            .filter(
                TStoreOnboardingRequest.store_name == request.store_name,
                TStoreOnboardingRequest.warehouse_id == request.warehouse_id,
                TStoreOnboardingRequest.is_deleted == False,
                TStoreOnboardingRequest.request_status.in_([2, 3, 5, 6])
            )
            .first()
        )

        if existing_request:
            return {
                "status": False,
                "message": "A request for this store already exists."
            }

        # Generate Request Number
        last_request = (
            db.query(TStoreOnboardingRequest.request_id)
            .order_by(TStoreOnboardingRequest.request_id.desc())
            .first()
        )

        next_id = (last_request[0] + 1) if last_request else 1

        request_number = f"SOR-{next_id:06d}"

        store_request = TStoreOnboardingRequest(

            request_number = request_number,

            warehouse_id = request.warehouse_id,

            requested_by = request.requested_by,

            store_name = request.store_name,

            store_type = request.store_type,

            contact_person = request.contact_person,

            contact_number = request.contact_number,

            email = request.email,

            address_line1 = request.address_line1,

            address_line2 = request.address_line2,

            city = request.city,

            state = request.state,

            country = request.country,

            pincode = request.pincode,

            latitude = request.latitude,

            longitude = request.longitude,

            expected_opening_date = request.expected_opening_date,

            operating_hours = request.operating_hours,

            proposed_store_manager = request.proposed_store_manager,

            justification = request.business_justification,

            request_status = request.status,

            created_by = request.created_by,

            created_date = datetime.now(),

            is_deleted = False

        )

        db.add(store_request)
        db.commit()
        db.refresh(store_request)

        return {
            "status": True,
            "message": "Store onboarding request created successfully.",
            "request_id": store_request.request_id,
            "request_number": store_request.request_number
        }

    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }