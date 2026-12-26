from fastapi import HTTPException
from sqlalchemy import select
from app.databasemodels.pharmacy_workforce import Employee
from app.db_models import TStores, TMasters
from app.services.pharmacy import today

RIGHTS = {"insights", "dispatch", "deliver", "finance", "schedule", "leave", "prepare", "approve", "pay", "inventory", "lookup", "sales", "review"}
ROLES = {
    "Owner": sorted(RIGHTS - {"review"}),
    "Branch Manager": ["insights", "dispatch", "schedule", "leave", "inventory", "sales", "lookup"],
    "Pharmacist": ["review", "lookup", "sales"],
    "Cashier": ["sales", "lookup"],
    "Inventory Manager": ["inventory", "lookup"],
    "Accountant": ["prepare", "pay", "finance"],
    "Sales Executive": ["sales", "lookup"],
    "Delivery Executive": ["deliver"],
}

# Existing platform owners retain their branch rights. A workforce role never
# grants ERP administration, retail access or pharmacist registration.
def platform_user(user):
    role = (user.role_master.role_name or "").upper().replace("_", " ")
    return user.role_id in (1, 2, 3) or role in {"SHOP OWNER", "STORE OWNER"}


def memberships(db, uid):
    return select(Employee, TStores).join(TStores, Employee.store_id == TStores.store_id).join(
        TMasters, TStores.business_type == TMasters.master_id
    ).where(Employee.user_id == uid, Employee.ended.is_(None), Employee.joined <= today(),
            TStores.is_active.is_(True), TStores.is_deleted.is_(False),
            TMasters.master_type_id == 18, TMasters.master_code == "PHARMACY")


def staff_stores(db, user):
    rows = db.execute(memberships(db, user.userid).order_by(TStores.store_name)).all()
    return [dict(store_id=s.store_id, store_code=s.store_code, store_name=s.display_name or s.store_name,
                 pickup_available=bool(s.pickup_available), business_type_code="PHARMACY",
                 staff_permissions=e.permissions) for e,s in rows]


def access(db, code, user):
    from app.services.store_orders_service import get_owner_store, _is_pharmacy
    if platform_user(user):
        store = get_owner_store(code, user, db)
        if not _is_pharmacy(store, db):
            raise HTTPException(403, "Pharmacy branch required.")
        if user.role_id == 3:
            return store, None, set(ROLES["Branch Manager"])
        return store, None, RIGHTS | {"manage"}
    row = db.execute(memberships(db, user.userid).where(TStores.store_code == code)).first()
    if not row:
        raise HTTPException(403, "No active employee assignment for this branch.")
    employee, store = row
    return store, employee, set(employee.permissions)


def permitted(rights, permission):
    if permission not in rights:
        raise HTTPException(403, "You do not have permission for this branch action.")


def operation_store(db, code, user, endpoint):
    store, _, rights = access(db, code, user)
    if platform_user(user):
        return store
    required = {
        "workspace": {"inventory", "sales"}, "locations": {"lookup", "inventory"},
        "add_medicine": {"inventory"}, "edit_medicine": {"inventory"},
        "create_category": {"inventory"}, "import_categories": {"inventory"},
        "import_medicines": {"inventory"}, "category_import_template": {"inventory"},
        "medicine_import_template": {"inventory"},
        "add_supplier": {"inventory"}, "purchase": {"inventory"}, "receive": {"inventory"},
        "cancel": {"inventory"}, "adjust": {"inventory"}, "create_location": {"inventory"},
        "layout": {"inventory"}, "transfer": {"inventory"},
        "queue": {"sales", "review"}, "hold": {"sales"}, "counter": {"sales"},
        "pay": {"sales"}, "collect": {"sales"}, "change": {"sales"},
        "image": {"review"}, "review": {"review"},
    }
    if not required.get(endpoint, set()).intersection(rights):
        raise HTTPException(403, "This operation is unavailable for your branch role.")
    return store
