from sqlalchemy.orm import Session
from app.utils.password import generate_password, hash_password
from app.utils.mail import send_supplier_credentials
from datetime import datetime
from app.models.suppliersModels.suppliers_models import (SuppliersCreateResponse,SupplierRequestResponse)
from app.db_models import TSuppliers,TSupplierRequest,TSupplierRequestHistory,TUsers



def get_all_suppliers(db: Session):
    try:
        suppliers = (
            db.query(TSuppliers)
            .filter(TSuppliers.is_deleted == False)
            .order_by(TSuppliers.supplier_id.desc())
            .all()
        )

        return {
            "status" : True,
            "data" : suppliers
        }

    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }
        
def get_all_suppliers_request(userid: int,db: Session):
    print("get all supplier request is calling")

    try:

        user_checking = (
            db.query(TUsers)
            .filter(TUsers.userid == userid)
            .first()
        )
        if user_checking:
            if user_checking.role_id in (1,2,3):
                suppliers_request = (
                    db.query(TSupplierRequest)
                    .order_by(TSupplierRequest.supplier_request_id.desc())
                    .all()
                )
            else:
                suppliers_request = (
                    db.query(TSupplierRequest)
                    .filter(TSupplierRequest.warehouse_id == user_checking.warehouse_id)
                    .order_by(TSupplierRequest.supplier_request_id.desc())
                    .all()
                )

            return {
                "status" : True,
                "data" : suppliers_request
            }

        else:
            return {
                "status": False,
                "message" : "User not found"
            }

    except Exception as e:
        db.rollback()
        return {
            "status" : False,
            "message" : str(e)
        }



def create_supplier_request(
    request: SupplierRequestResponse,
    db: Session
):
    print("Create Supplier Request is calling")

    try:

        # ---------------------------------------------------------
        # 1. Check duplicate supplier request
        # ---------------------------------------------------------
        existing = (
            db.query(TSupplierRequest)
            .filter(
                TSupplierRequest.supplier_name == request.supplier_name,
                TSupplierRequest.warehouse_id == request.warehouse_id,
                TSupplierRequest.is_deleted == False
            )
            .first()
        )

        if existing:
            return {
                "status": False,
                "message": "Supplier Request Already Exists"
            }

        # ---------------------------------------------------------
        # 2. Generate request number
        # ---------------------------------------------------------
        last_request = (
            db.query(TSupplierRequest)
            .order_by(
                TSupplierRequest.supplier_request_id.desc()
            )
            .first()
        )

        if last_request:
            next_id = last_request.supplier_request_id + 1
        else:
            next_id = 1

        request_number = f"SUP-REQ-{next_id:05d}"

        # ---------------------------------------------------------
        # 3. Create Supplier Request
        # ---------------------------------------------------------
        new_request = TSupplierRequest(

            request_number=request_number,

            warehouse_id=request.warehouse_id,
            requested_by=request.requested_by,

            supplier_name=request.supplier_name,
            supplier_type=request.supplier_type,
            business_name=request.business_name,
            description=request.description,

            contact_person=request.contact_person,
            contact_number=request.contact_number,
            email=request.email,
            website=request.website,

            address_line1=request.address_line1,
            address_line2=request.address_line2,
            area=request.area,
            landmark=request.landmark,

            city=request.city,
            district=request.district,
            state=request.state,
            country=request.country,
            pincode=request.pincode,

            gst_number=request.gst_number,
            pan_number=request.pan_number,
            tax_registration_type=request.tax_registration_type,

            justification=request.justification,

            request_status=request.request_status,

            admin_remarks=None,
            approved_by=None,
            approved_date=None,

            supplier_id=None,

            created_by=request.created_by,
            created_date=datetime.now(),

            modified_by=None,
            modified_date=None,

            is_deleted=False
        )

        db.add(new_request)

        # Get generated supplier_request_id
        db.flush()

        # ---------------------------------------------------------
        # 4. Create History
        # ---------------------------------------------------------
        history = TSupplierRequestHistory(

            supplier_request_id=new_request.supplier_request_id,

            request_status=request.request_status,

            action="REQUEST_SUBMITTED",

            remarks="Supplier request submitted successfully.",

            action_by=request.requested_by,

            action_date=datetime.now(),

            created_by=request.created_by,

            created_date=datetime.now(),

            is_deleted=False
        )

        db.add(history)

        # ---------------------------------------------------------
        # 5. Commit
        # ---------------------------------------------------------
        db.commit()

        db.refresh(new_request)

        return {
            "status": True,
            "message": "Supplier Request Created Successfully",
            "data": {
                "supplier_request_id":
                    new_request.supplier_request_id,

                "request_number":
                    new_request.request_number,

                "request_status":
                    new_request.request_status
            }
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }

def create_supplier(
    request: SuppliersCreateResponse,
    db: Session
):
    print("Create Supplier is calling")

    try:
        existing = (
            db.query(TSuppliers)
            .filter(
                TSuppliers.supplier_name == request.supplier_name,
                TSuppliers.is_deleted == False
            )
            .first()
        )

        if existing:
            return {
                "status": False,
                "message": "Supplier name already exists"
            }

        existing_user = (
            db.query(TUsers)
            .filter(
                TUsers.username == request.email
            )
            .first()
        )

        if existing_user:
            return {
                "status": False,
                "message": "User with supplier email already exists"
            }
    
        temporary_password = generate_password(12)
        hashed_password = hash_password(temporary_password)

        # Generate supplier code
        last_supplier = (
            db.query(TSuppliers)
            .order_by(TSuppliers.supplier_id.desc())
            .first()
        )
        
        if last_supplier:
            next_id = last_supplier.supplier_id + 1
        else:
            next_id = 1
        
        supplier_code = f"SUP-{next_id:05d}"

        # Create new supplier
        new_supplier = TSuppliers(
            supplier_code=supplier_code,
            supplier_name=request.supplier_name,
            supplier_type=request.supplier_type,
            business_name=request.business_name,
            description=request.description,

            # Contact
            contact_person=request.contact_person,
            contact_number=request.contact_number,
            alternate_contact_number=request.alternate_contact_number,
            email=request.email,
            website=request.website,

            # Address
            address_line1=request.address_line1,
            address_line2=request.address_line2,
            area=request.area,
            landmark=request.landmark,
            city=request.city,
            district=request.district,
            state=request.state,
            country=request.country,
            pincode=request.pincode,

            # Tax
            gst_number=request.gst_number,
            pan_number=request.pan_number,
            tax_registration_type=request.tax_registration_type,

            # Banking
            bank_name=request.bank_name,
            account_number=request.account_number,
            ifsc_code=request.ifsc_code,
            account_holder_name=request.account_holder_name,
            branch_name=request.branch_name,

            # Supplier configuration
            payment_terms=request.payment_terms,
            credit_limit=request.credit_limit,
            credit_days=request.credit_days,
            currency=request.currency,
            lead_time=request.lead_time,
            minimum_order_value=request.minimum_order_value,
            minimum_order_quantity=request.minimum_order_quantity,

            # Status
            is_active=True,
            is_deleted=False,

            # Audit Fields
            created_by=request.created_by,
            created_date=datetime.now(),
            modified_by=request.created_by,
            modified_date=datetime.now()
        )

        db.add(new_supplier)
        db.flush()  # This ensures new_supplier.supplier_id is generated

        # ============================================================
        # CREATE SUPPLIER REQUEST HISTORY - Using supplier_request_id
        # ============================================================
        history = TSupplierRequestHistory(
            supplier_request_id= new_supplier.supplier_id,  # This is the parameter passed from router
            request_status=5,  # 5 = Approved
            action="REQUEST_APPROVED",
            remarks="Supplier created successfully.",
            action_by=request.created_by,
            action_date=datetime.now(),
            created_by=request.created_by,
            created_date=datetime.now(),
            is_deleted=False
        )
        db.add(history)

        # ============================================================
        # UPDATE SUPPLIER REQUEST STATUS - Using supplier_request_id
        # ============================================================
        supplier_request = (
            db.query(TSupplierRequest)
            .filter(TSupplierRequest.supplier_request_id == request.supplier_request_id)
            .first()
        )
        
        if supplier_request:
            supplier_request.request_status = 7  # 7 = Completed
            supplier_request.supplier_id = new_supplier.supplier_id
            supplier_request.modified_by = request.created_by
            supplier_request.modified_date = datetime.now()
            db.add(supplier_request)

        # ============================================================
        # CREATE USER FOR SUPPLIER
        # ============================================================
        last_user = (
            db.query(TUsers)
            .order_by(TUsers.userid.desc())
            .first()
        )

        # Handle employee_code properly
        if last_user and last_user.employee_code:
            try:
                if isinstance(last_user.employee_code, str):
                    next_employee_code = int(last_user.employee_code) + 1
                else:
                    next_employee_code = last_user.employee_code + 1
            except (ValueError, TypeError):
                next_employee_code = 1
        else:
            next_employee_code = 1

        add_new_user = TUsers(
            username=request.email,
            mobilenumber=request.contact_number,
            password=hashed_password,
            firstname = request.supplier_name,
            createddate=datetime.now(),
            role_id=18,  # Role 18 = Supplier
            employee_code=str(next_employee_code) if isinstance(last_user.employee_code, str) else next_employee_code,
            date_of_joining=datetime.now(),
            created_by=request.created_by,
            warehouse_id=request.warehouse_id,
            department_id=7,
            designation_id=21
        )

        db.add(add_new_user)

        # Commit all changes
        db.commit()
        db.refresh(new_supplier)

        # Send email with credentials
        email_sent = send_supplier_credentials(
            recipient_email=request.email,
            supplier_name=request.supplier_name,
            username=request.email,
            temporary_password=temporary_password
        )

        if not email_sent:
            return {
                "status": True,
                "message": "Supplier created successfully, but email could not be sent.",
                "data": {
                    "supplier_id": new_supplier.supplier_id,
                    "supplier_code": new_supplier.supplier_code,
                    "supplier_name": new_supplier.supplier_name
                }
            }

        return {
            "status": True,
            "message": "Supplier created successfully",
            "data": {
                "supplier_id": new_supplier.supplier_id,
                "supplier_code": new_supplier.supplier_code,
                "supplier_name": new_supplier.supplier_name
            }
        }

    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }