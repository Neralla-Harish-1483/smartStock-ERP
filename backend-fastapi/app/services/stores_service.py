import re
import bcrypt
from sqlalchemy.orm import Session
from sqlalchemy import text,desc,func
from datetime import datetime
from app.models.storesModels.stores import StoreRequestResponse,CreateRequestResponse,UpdateStoreRequest,DeleteStoreRequest
from app.db_models import TStores,TStoreOnboardingRequest,TStoreOnboardingHistory,TUsers,TMasterTypes,TMasters,TWarehouse,TRoles
from app.utils.mail import send_store_onboarded_email

DEFAULT_STORE_OWNER_PASSWORD = "Test@123"
STORE_OWNER_ROLES = ("SHOP OWNER", "STORE OWNER")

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

        if request.business_type is not None and not _business_types(db).filter(TMasters.master_id == request.business_type).first():
            return {"status": False, "message": "Select an active business type."}

        # Check duplicate request
        existing_request = (
            db.query(TStoreOnboardingRequest)
            .filter(
                TStoreOnboardingRequest.store_name == request.store_name.strip(),
                TStoreOnboardingRequest.warehouse_id == request.warehouse_id,
                TStoreOnboardingRequest.is_deleted == False,
                TStoreOnboardingRequest.request_status.in_(["2", "3", "5", "6"])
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
            business_type=request.business_type,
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
            request_status=str(request.request_status),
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

def _business_types(db: Session):
    return db.query(TMasters).join(TMasters.master_type).filter(
        TMasterTypes.master_type_id == 18,
        TMasterTypes.is_active.is_(True),
        TMasterTypes.is_deleted.is_(False),
        TMasters.is_active.is_(True),
        TMasters.is_deleted.is_(False),
    )


def _validate_store(request: CreateRequestResponse, db: Session, store_id: int | None = None):
    """Return an error message if the store cannot be saved, otherwise None."""

    if request.business_type is not None:
        selected = _business_types(db).filter(TMasters.master_id == request.business_type).first()
        if selected is None:
            return "Select an active business type."

    warehouse = (
        db.query(TWarehouse.warehouse_id)
        .filter(TWarehouse.warehouse_id == request.warehouse_id)
        .first()
    )
    if not warehouse:
        return f"Warehouse {request.warehouse_id} does not exist."

    if request.store_manager_id is not None:
        manager = (
            db.query(TUsers.userid)
            .filter(TUsers.userid == request.store_manager_id)
            .first()
        )
        if not manager:
            return f"Store manager {request.store_manager_id} does not exist."

    same_name = db.query(TStores.store_id).filter(
        TStores.store_name == request.store_name,
        TStores.warehouse_id == request.warehouse_id,
        TStores.is_deleted == False
    )
    if store_id is not None:
        same_name = same_name.filter(TStores.store_id != store_id)
    if same_name.first():
        return "Store already exists."

    # store_code is unique in the database, including deleted stores
    store_code = (request.store_code or "").strip()
    if store_code:
        same_code = db.query(TStores.store_id).filter(TStores.store_code == store_code)
        if store_id is not None:
            same_code = same_code.filter(TStores.store_id != store_id)
        if same_code.first():
            return f"Store code {store_code} is already in use."

    return None


def _store_values(request: CreateRequestResponse):
    """Columns that are editable from the store form."""

    fields = (
        "store_name", "display_name", "store_type", "business_type", "description",
        "warehouse_id", "store_manager_id",
        "owner_name", "owner_email", "owner_mobile", "alternate_mobile", "username",
        "contact_person", "contact_number", "email",
        "address_line1", "address_line2", "area", "landmark",
        "city", "district", "state", "country", "pincode",
        "delivery_radius", "delivery_available", "pickup_available",
        "minimum_order", "delivery_charge", "free_delivery_above",
        "opening_time", "closing_time", "operating_hours", "weekly_off", "is_24x7",
        "gst_enabled", "bank_account",
        "visible_to_customers", "accept_online_orders", "auto_accept_orders",
        "return_policy", "is_active",
    )
    values = {field: getattr(request, field) for field in fields}

    values["opening_date"] = request.expected_opening_date
    values["opening_time"] = _parse_store_time(request.opening_time, "Opening time")
    values["closing_time"] = _parse_store_time(request.closing_time, "Closing time")
    # These are text columns in t_stores
    values["payment_methods"] = ",".join(request.payment_methods)
    values["latitude"] = None if request.latitude is None else str(request.latitude)
    values["longitude"] = None if request.longitude is None else str(request.longitude)

    return values


def _parse_store_time(value: str | None, field_name: str):
    """Convert onboarding time strings into values accepted by SQL TIME columns."""
    if value is None or not str(value).strip():
        return None
    if hasattr(value, "hour") and hasattr(value, "minute"):
        return value

    normalized = str(value).strip()
    for time_format in ("%I:%M %p", "%I:%M%p", "%H:%M", "%H:%M:%S"):
        try:
            return datetime.strptime(normalized, time_format).time()
        except ValueError:
            continue
    raise ValueError(f"{field_name} must use a valid time, such as 09:00 AM.")


class StoreOwnerError(Exception):
    """The store owner's login cannot be created; the message is shown to the user."""


def _is_store_owner_role(role):
    name = (role.role_name or "").strip().upper().replace("_", " ") if role else ""
    return name in STORE_OWNER_ROLES


def _get_or_create_store_owner(email: str, store: TStores, request: CreateRequestResponse, db: Session):
    """Return (user, created). Does not commit, so it is saved together with the store."""

    user = (
        db.query(TUsers)
        .filter(func.lower(TUsers.username) == email.lower())
        .first()
    )

    if user:
        # One owner can have several stores; never reset an existing password.
        if user.is_deleted:
            raise StoreOwnerError(f"The user account {email} was deleted. Use a different owner email.")
        if not _is_store_owner_role(user.role_master):
            raise StoreOwnerError(
                f"{email} already belongs to a user who is not a store owner. Use a different owner email."
            )
        return user, False

    role = next(
        (
            r for r in db.query(TRoles).order_by(TRoles.role_id).all()
            if r.is_active and not r.is_deleted and _is_store_owner_role(r)
        ),
        None
    )
    if not role:
        raise StoreOwnerError("The SHOP_OWNER role does not exist. Create it under Roles first.")

    owner_name = (request.owner_name or request.contact_person or request.store_name).strip()
    firstname, _, lastname = owner_name.partition(" ")

    user = TUsers(
        employee_code=f"STORE-{store.store_id:05d}",
        username=email,
        firstname=firstname,
        lastname=lastname.strip() or None,
        mobilenumber=request.owner_mobile or request.contact_number or None,
        password=bcrypt.hashpw(
            DEFAULT_STORE_OWNER_PASSWORD.encode(),
            bcrypt.gensalt()
        ).decode(),
        role_id=role.role_id,
        warehouse_id=request.warehouse_id,
        date_of_joining=datetime.now().date(),
        status=True,
        created_by=request.created_by,
        createddate=datetime.now(),
        remarks="Created automatically during store onboarding"
    )
    db.add(user)
    db.flush()

    return user, True


def create_store(request: CreateRequestResponse, db: Session):

    print("Create Store is calling...")

    try:

        if not request.request_id:
            return {
                "status": False,
                "message": "A store must be submitted and approved before onboarding can create it."
            }

        approved_request = (
            db.query(TStoreOnboardingRequest)
            .filter(
                TStoreOnboardingRequest.request_id == request.request_id,
                TStoreOnboardingRequest.is_deleted == False
            )
            .first()
        )
        if not approved_request or str(approved_request.request_status).strip() not in {"5", "6"}:
            return {
                "status": False,
                "message": "Only an approved store request can proceed to onboarding."
            }

        if approved_request.business_type is not None:
            request = request.model_copy(update={"business_type": approved_request.business_type})

        error = _validate_store(request, db)
        if error:
            print(f"Store NOT created: {error}")
            return {
                "status": False,
                "message": error
            }

        # The owner's email is the login username. The warehouse form only has "email".
        owner_email = (request.owner_email or request.email or "").strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", owner_email):
            raise StoreOwnerError("A valid owner email is required to create the store owner's login.")

        store_code = (request.store_code or "").strip()

        if not store_code:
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
            **_store_values(request),
            store_code=store_code,

            # 0 / missing means the store was not created from a request
            request_id=request.request_id or None,
            request_number=request.request_number if request.request_id else None,

            is_deleted=False,

            created_by=request.created_by,
            created_date=request.created_date,
            modified_by=request.modified_by,
            modified_date=request.modified_date
        )

        store.owner_email = owner_email

        db.add(store)
        db.flush()

        owner, owner_created = _get_or_create_store_owner(owner_email, store, request, db)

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
            onboarding_request.request_status = "7"   # Completed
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

        result = {
            "status": True,
            "message": "Store created successfully.",
            "store_id": store.store_id,
            "store_code": store.store_code,
            "owner_userid": owner.userid,
            "owner_created": owner_created
        }
        email_args = {
            "recipient_email": owner.username,
            "owner_name": " ".join(filter(None, [owner.firstname, owner.lastname])),
            "store_name": store.store_name,
            "store_code": store.store_code,
            "temporary_password": DEFAULT_STORE_OWNER_PASSWORD if owner_created else None
        }

    except StoreOwnerError as e:
        db.rollback()
        print(f"Store NOT created: {e}")

        return {
            "status": False,
            "message": str(e)
        }

    except Exception as e:
        db.rollback()
        print(f"Store NOT created: {e}")

        return {
            "status": False,
            "message": str(e)
        }

    # The store is already saved, so a mail problem must not report it as failed.
    result["email_sent"] = send_store_onboarded_email(**email_args)
    result["message"] += (
        f" Login details were emailed to {email_args['recipient_email']}."
        if result["email_sent"]
        else f" But the email to {email_args['recipient_email']} could not be sent."
    )
    return result


def update_store(request: UpdateStoreRequest, db: Session):
    try:
        store = (
            db.query(TStores)
            .filter(
                TStores.store_id == request.store_id,
                TStores.is_deleted == False
            )
            .first()
        )

        if not store:
            return {
                "status": False,
                "message": "Store not found."
            }

        error = _validate_store(request, db, store_id=store.store_id)
        if error:
            print(f"Store NOT updated: {error}")
            return {
                "status": False,
                "message": error
            }

        for field, value in _store_values(request).items():
            if field == "business_type" and field not in request.model_fields_set:
                continue
            setattr(store, field, value)

        store_code = (request.store_code or "").strip()
        if store_code:
            store.store_code = store_code

        store.modified_by = request.modified_by
        store.modified_date = datetime.now()

        db.commit()

        return {
            "status": True,
            "message": "Store updated successfully.",
            "store_id": store.store_id,
            "store_code": store.store_code
        }

    except Exception as e:
        db.rollback()
        print(f"Store NOT updated: {e}")

        return {
            "status": False,
            "message": str(e)
        }


def delete_store(request: DeleteStoreRequest, db: Session):
    try:
        store = (
            db.query(TStores)
            .filter(
                TStores.store_id == request.store_id,
                TStores.is_deleted == False
            )
            .first()
        )

        if not store:
            return {
                "status": False,
                "message": "Store not found."
            }

        # Soft delete: orders and onboarding history still reference the store
        store.is_deleted = True
        store.modified_by = request.modified_by
        store.modified_date = datetime.now()

        db.commit()

        return {
            "status": True,
            "message": "Store deleted successfully."
        }

    except Exception as e:
        db.rollback()
        print(f"Store NOT deleted: {e}")

        return {
            "status": False,
            "message": str(e)
        }


def get_store_types(db: Session):
    print("Fetching store types from the database...")

    try:
        store_types = (
            db.query(TMasters)
            .filter(
                TMasters.master_type_id == 17,
                TMasters.is_active == True,
                TMasters.is_deleted == False,
            )
            .order_by(TMasters.master_name.asc())
            .all()
        )

        store_types_list = [
            {
                "master_id": st.master_id,
                "master_name": st.master_name,
                "master_code": st.master_code,
                "master_description": st.master_description,
                "is_active": st.is_active,
            }
            for st in store_types
        ]

        return {
            "status": True,
            "data": store_types_list,
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
        }

def get_business_types(db: Session):
    try:
        business_types = _business_types(db).order_by(TMasters.master_name.asc()).all()

        business_types_list = [
            {
                "master_id": bt.master_id,
                "master_name": bt.master_name,
                "master_code": bt.master_code,
                "master_description": bt.master_description,
                "is_active": bt.is_active,
            }
            for bt in business_types
        ]

        return {
            "status": True,
            "data": business_types_list,
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
        }
def get_payment_options(db: Session):
    print("Fetching payment options from the database...")

    try:
        payment_options = (
            db.query(TMasters)
            .filter(
                TMasters.master_type_id == 19,
                TMasters.is_active == True,
                TMasters.is_deleted == False,
            )
            .order_by(TMasters.master_name.asc())
            .all()
        )

        payment_options_list = [
            {
                "master_id": po.master_id,
                "master_name": po.master_name,
                "master_code": po.master_code,
                "master_description": po.master_description,
                "is_active": po.is_active,
            }
            for po in payment_options
        ]

        return {
            "status": True,
            "data": payment_options_list,
        }

    except Exception as e:
        return {
            "status": False,
            "message": str(e),
        }
