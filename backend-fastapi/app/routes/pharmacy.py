from fastapi import Request, APIRouter, Depends, HTTPException, File, UploadFile
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from fastapi.responses import StreamingResponse
from io import BytesIO
from app.env import get_db
from app.routes.store_orders import get_authenticated_user
from app.services import pharmacy as rx, pharmacy_racks as racks, pharmacy_imports as pharmacy_imports
from app.models.pharmacy import NewLocation, RackPosition, StockMove
from app.models.pharmacy import MedicineForm, SupplierForm, PurchaseForm, Receipt, Adjustment
from app.models.pharmacy_categories import PharmacyCategoryForm

router = APIRouter(prefix="/stores/{store_code}/pharmacy", tags=["Pharmacy"])


def context(store_code: str, user=Depends(get_authenticated_user), db: Session = Depends(get_db),
            request: Request = None):
    from app.services.workforce_access import operation_store
    endpoint = request.scope["endpoint"].__name__ if request else ""
    store = operation_store(db, store_code, user, endpoint)
    try:
        yield db, store, user
    except Exception:
        db.rollback()
        raise


def save(db, operation, *args):
    try:
        operation(db, *args)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Duplicate entry or invalid reference. Check the branch records.") from exc
    except Exception:
        db.rollback()
        raise
    return {"saved": True}


@router.get("")
def workspace(ctx=Depends(context)):
    db, store, _ = ctx
    data = rx.snapshot(db, store.store_id)
    from app.services.workforce_access import platform_user, access
    if not platform_user(ctx[2]) and "inventory" not in access(db, store.store_code, ctx[2])[2]:
        return {"medicines": [{k:v for k,v in m.items() if k != "cost"} for m in data["medicines"]],
                "categories": data["categories"],
                "batches": [{k:v for k,v in b.items() if k not in ("unit_cost","invoice")} for b in data["batches"]]}
    return data


@router.post("/categories")
def create_category(form: PharmacyCategoryForm, ctx=Depends(context)):
    db,store,user=ctx
    return save(db,rx.create_pharmacy_category,store,user,form)


def import_result(db, operation, *args):
    try:
        result = operation(db, *args)
        db.commit()
        return {"data": result}
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Duplicate entry or invalid reference in the import.") from exc
    except Exception:
        db.rollback()
        raise


@router.get("/imports/categories/template")
def category_import_template(ctx=Depends(context)):
    return StreamingResponse(BytesIO(pharmacy_imports.template("categories")),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="pharmacy_categories_template.xlsx"'})


@router.get("/imports/medicines/template")
def medicine_import_template(ctx=Depends(context)):
    return StreamingResponse(BytesIO(pharmacy_imports.template("medicines")),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="pharmacy_medicines_template.xlsx"'})


@router.post("/imports/categories")
def import_categories(file: UploadFile = File(...), ctx=Depends(context)):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "Choose an .xlsx Excel file.")
    db, store, user = ctx
    return import_result(db, pharmacy_imports.import_categories, store, user,
                         file.file.read(10 * 1024 * 1024 + 1))


@router.post("/imports/medicines")
def import_medicines(file: UploadFile = File(...), ctx=Depends(context)):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "Choose an .xlsx Excel file.")
    db, store, user = ctx
    return import_result(db, pharmacy_imports.import_medicines, store, user,
                         file.file.read(10 * 1024 * 1024 + 1))


@router.post("/medicines")
def add_medicine(form: MedicineForm, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, rx.create_medicine, store, user, form)


@router.post("/medicines/{key}")
def edit_medicine(key: int, form: MedicineForm, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, rx.update_medicine, store, user, key, form)


@router.post("/suppliers")
def add_supplier(form: SupplierForm, ctx=Depends(context)):
    db, store, user = ctx
    form.code = form.code.upper()
    db.add(rx.Supplier(store_id=store.store_id, created_by=user.userid, **form.model_dump()))
    return save(db, Session.flush)


@router.post("/purchases")
def purchase(form: PurchaseForm, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, rx.order, store.store_id, user.userid, form)


@router.post("/purchases/{key}/receive")
def receive(key: int, form: Receipt, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, rx.receive, store.store_id, user.userid, key, form)


@router.post("/purchases/{key}/cancel")
def cancel(key: int, ctx=Depends(context)):
    db, store, _ = ctx
    rx.lock_branch(db, store.store_id)
    po = rx.find(db, rx.Purchase, store.store_id, key)
    rx.require(not db.scalar(rx.branch(rx.Batch, store.store_id).where(rx.Batch.purchase_id == key)),
               "Purchases with receipts cannot be cancelled.")
    po.cancelled = True
    db.commit()
    return {"saved": True}


@router.post("/batches/{key}/adjust")
def adjust(key: int, form: Adjustment, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, rx.adjust, store.store_id, user.userid, key, form)


@router.get("/locations")
def locations(product_id: int | None = None, ctx=Depends(context)):
    db, store, _ = ctx
    return racks.location_snapshot(db, store.store_id, product_id)


@router.post("/locations")
def create_location(form: NewLocation, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, racks.add_location, store.store_id, user.userid, form)


@router.post("/locations/layout")
def layout(form: RackPosition, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, racks.reposition, store.store_id, user.userid, form)


@router.post("/locations/move")
def transfer(form: StockMove, ctx=Depends(context)):
    db, store, user = ctx
    return save(db, racks.move, store.store_id, user.userid, form)
