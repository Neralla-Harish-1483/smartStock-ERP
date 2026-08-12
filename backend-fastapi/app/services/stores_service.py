from sqlalchemy.orm import Session
from sqlalchemy import text,desc
from datetime import datetime
from app.models.storesModels.stores import StoreRequestResponse,CreateRequestResponse
from app.db_models import TStores,TStoreOnboardingRequest,TStoreOnboardingHistory,TUsers

def get_all_stores(userid: int, db: Session):
    print("Fetching all stores from the database...")

    user = (
        db.query(TUsers)
        .filter(TUsers.userid == userid)
        .first()
    )

    if not user:
        return {
            "status": False,
            "message": "User not found",
            "data": []
        }

    # Admin / Super Admin / Master
    if user.role_id in (1, 2, 3):
        stores = (
            db.query(TStores)
            .filter(TStores.is_deleted == False)
            .order_by(TStores.store_id.desc())
            .all()
        )

    # Warehouse Users
    else:
        stores = (
            db.query(TStores)
            .filter(
                TStores.warehouse_id == user.warehouse_id,
                TStores.is_deleted == False
            )
            .order_by(TStores.store_id.desc())
            .all()
        )

    return {
        "status": True,
        "data": stores
    }
    
def get_all_stores_request(userid:int,db: Session):
    print("get all store request is calling")

    user = (
        db.query(TUsers)
        .filter(TUsers.userid == userid)
        .first()
    )

    if not user:
        return {
            "status" : False,
            "message" : "User not found",
            "date" : []
        }
    
    if user.role_id in (1,2,3):
        store_request = (
            db.query(TStoreOnboardingRequest)
            .filter(TStoreOnboardingRequest.is_deleted == False)
            .order_by(TStoreOnboardingRequest.store_id.desc())
            .all()
        )
    else:
        store_request = (
            db.query(TStoreOnboardingRequest)
            .filter(TStoreOnboardingRequest.warehouse_id == user.warehouse_id)
            .order_by(TStoreOnboardingRequest.request_id.desc())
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
                TStoreOnboardingRequest.store_name == request.store_name.strip(),
                TStoreOnboardingRequest.warehouse_id == request.warehouse_id,
                TStoreOnboardingRequest.is_deleted == False,
                TStoreOnboardingRequest.request_status.in_([2, 3, 5, 6])
            )
            .first()
        )

        if existing_request:
            return {
                "status": False,
                "message": f"Store request already exists. Request No : {existing_request.request_number}"
            }

        # Generate Request Number
        last_request = (
            db.query(TStoreOnboardingRequest.request_id)
            .order_by(TStoreOnboardingRequest.request_id.desc())
            .first()
        )

        next_id = (last_request[0] + 1) if last_request else 1
        request_number = f"SOR-{next_id:06d}"

        # Create Store Request
        store_request = TStoreOnboardingRequest(
            request_number=request_number,
            warehouse_id=request.warehouse_id,
            requested_by=request.requested_by,
            store_name=request.store_name.strip(),
            store_type=request.store_type,
            contact_person=request.contact_person,
            contact_number=request.contact_number,
            email=request.email,
            address_line1=request.address_line1,
            address_line2=request.address_line2,
            city=request.city,
            state=request.state,
            country=request.country,
            pincode=request.pincode,
            latitude=request.latitude,
            longitude=request.longitude,
            expected_opening_date=request.expected_opening_date,
            operating_hours=request.operating_hours,
            proposed_store_manager=request.proposed_store_manager,
            justification=request.business_justification,
            request_status=request.request_status,
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(store_request)

        # Generate request_id before history
        db.flush()

        # Create History Entry
        history = TStoreOnboardingHistory(
            request_id=store_request.request_id,
            request_number=store_request.request_number,
            warehouse_id=store_request.warehouse_id,
            store_id=None,
            action_type="Request Created",
            previous_status=None,
            current_status=store_request.request_status,
            remarks="Store onboarding request submitted.",
            action_by=request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )

        db.add(history)

        # Commit both together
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

def create_store(request: CreateRequestResponse, db: Session):
    print("Create Store is calling...")

    try:

        # Check Duplicate Store
        existing_store = (
            db.query(TStores)
            .filter(
                TStores.store_name == request.store_name,
                TStores.warehouse_id == request.warehouse_id,
                TStores.is_deleted == False
            )
            .first()
        )

        if existing_store:
            return {
                "status": False,
                "message": "Store already exists."
            }

        # Generate Store Code
        last_store = (
            db.query(TStores.store_id)
            .order_by(TStores.store_id.desc())
            .first()
        )

        next_id = (last_store[0] + 1) if last_store else 1
        store_code = f"STR-{next_id:05d}"

        # Create Store
        store = TStores(

            store_name=request.store_name,
            display_name=request.display_name,
            store_code=store_code,
            store_type=request.store_type,
            business_type=request.business_type,
            description=request.description,

            warehouse_id=request.warehouse_id,
            store_manager_id=request.store_manager_id,

            owner_name=request.owner_name,
            owner_email=request.owner_email,
            owner_mobile=request.owner_mobile,
            alternate_mobile=request.alternate_mobile,
            username=request.username,

            contact_person=request.contact_person,
            contact_number=request.contact_number,
            email=request.email,

            address_line1=request.address_line1,
            address_line2=request.address_line2,
            area=request.area,
            landmark=request.landmark,
            city=request.city,
            district=request.district,
            state=request.state,
            country=request.country,
            pincode=request.pincode,

            latitude=request.latitude,
            longitude=request.longitude,

            delivery_radius=request.delivery_radius,
            delivery_available=request.delivery_available,
            pickup_available=request.pickup_available,

            minimum_order=request.minimum_order,
            delivery_charge=request.delivery_charge,
            free_delivery_above=request.free_delivery_above,

            opening_date=request.expected_opening_date,
            opening_time=request.opening_time,
            closing_time=request.closing_time,
            operating_hours=request.operating_hours,
            weekly_off=request.weekly_off,
            is_24x7=request.is_24x7,

            gst_enabled=request.gst_enabled,
            payment_methods=request.payment_methods,
            bank_account=request.bank_account,

            visible_to_customers=request.visible_to_customers,
            accept_online_orders=request.accept_online_orders,
            auto_accept_orders=request.auto_accept_orders,
            return_policy=request.return_policy,

            request_id=request.request_id,
            request_number=request.request_number,

            is_active=request.is_active,
            is_deleted=request.is_deleted,

            created_by=request.created_by,
            created_date=request.created_date,
            modified_by=request.modified_by,
            modified_date=request.modified_date
        )

        db.add(store)
        db.flush()

        # Update Onboarding Request
        onboarding_request = (
            db.query(TStoreOnboardingRequest)
            .filter(
                TStoreOnboardingRequest.request_id == request.request_id
            )
            .first()
        )

        if onboarding_request:

            previous_status = onboarding_request.request_status

            onboarding_request.store_id = store.store_id
            onboarding_request.request_status = 7   # Completed
            onboarding_request.modified_by = request.modified_by
            onboarding_request.modified_date = datetime.now()

            # History Entry
            history = TStoreOnboardingHistory(

                request_id=onboarding_request.request_id,

                request_number=onboarding_request.request_number,

                warehouse_id=onboarding_request.warehouse_id,

                store_id=store.store_id,

                action_type="Store Onboarded",

                previous_status=previous_status,

                current_status=7,

                remarks="Store onboarding completed successfully.",

                action_by=request.modified_by,

                action_date=datetime.now(),

                created_by=request.created_by,

                created_date=datetime.now(),

                is_deleted=False

            )


        db.add(history)
        db.commit()
        db.refresh(store)
        db.refresh(history)

        return {
            "status": True,
            "message": "Store created successfully.",
            "store_id": store.store_id,
            "store_code": store.store_code
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }