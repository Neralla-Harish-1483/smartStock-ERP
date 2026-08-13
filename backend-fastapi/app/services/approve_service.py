from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.models.approveModels.approve_models import (StatusResponse,SupplierStatusResponse)
from app.db_models import TStoreOnboardingRequest,TStoreOnboardingHistory,TSupplierRequest,TSupplierRequestHistory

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

        # Save previous status
        previous_status = store_request.request_status

        # Update request
        store_request.request_status = request.request_status
        store_request.modified_by = request.modified_by
        store_request.modified_date = request.modified_date

        # Add history
        history = TStoreOnboardingHistory(

            request_id=request.request_id,

            request_number=request.request_number,

            warehouse_id=request.warehouse_id,

            store_id=store_request.store_id,

            action_type=request.action_type,

            previous_status=previous_status,

            current_status=request.request_status,

            remarks=request.remarks,

            action_by=request.modified_by,

            action_date=datetime.now(),

            created_by=request.modified_by,

            created_date=datetime.now(),

            is_deleted=False

        )

        db.add(history)

        db.commit()

        db.refresh(store_request)

        return {
            "status": True,
            "message": "Request status updated successfully",
            "data": {
                "request_id": store_request.request_id,
                "previous_status": previous_status,
                "current_status": store_request.request_status
            }
        }

    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }

def supplier_status_approve(
    request: SupplierStatusResponse,
    db: Session
):
    print("Supplier status approve is calling:", request)

    try:

        # Get existing supplier request
        supplier_request = (
            db.query(TSupplierRequest)
            .filter(
                TSupplierRequest.supplier_request_id == request.request_id
            )
            .first()
        )

        if not supplier_request:
            return {
                "status": False,
                "message": "Supplier request not found"
            }

        # Save previous status
        previous_status = supplier_request.request_status

        # Update existing supplier request
        supplier_request.request_status = request.request_status
        supplier_request.modified_by = request.modified_by
        supplier_request.modified_date = datetime.now()

        # Add history
        supplier_history = TSupplierRequestHistory(
            supplier_request_id=supplier_request.supplier_request_id,
            request_status=request.request_status,
            action=request.action_type,
            remarks=request.remarks,
            action_by=request.modified_by,
            action_date=datetime.now(),
            created_by=request.modified_by,
            created_date=datetime.now()
        )

        db.add(supplier_history)

        # Commit both changes
        db.commit()

        # Refresh updated request
        db.refresh(supplier_request)

        return {
            "status": True,
            "message": "Supplier request status updated successfully",
            "data": {
                "request_id": supplier_request.supplier_request_id,
                "previous_status": previous_status,
                "current_status": supplier_request.request_status
            }
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
    print("supplier status approve is calling")

    try:
        supplier_request_check = (
            db.query(TSupplierRequest)
            .filter(TSupplierRequest.supplier_request_id == request.supplier_request_id)
            .first()
        )
        if supplier_request_check:
            # t_supplier_request status is updating
            supplier_request = TSupplierRequest(
                requested_status = request.request_status,
                modified_by = request.modified_by,
                modified_date = datetime.now()
            )
            # history
            supplier_request_update = TSuppierRequestHistory(
                supplier_request_id = supplier_request_check.request_id,
                request_status =  request.request_status,
                action = request.action,
                remarks = request.remarks,
                action_by = request.created_by,
                action_date = datetime.now(),
                created_by = supplier_request_check.created_by,
                created_date = datetime.now()
            )
        return {
            "status":  True
        }
    except Exception as e:
        db.rollback()
        return {
            "status" : False,
            "message" : str(e)
        }