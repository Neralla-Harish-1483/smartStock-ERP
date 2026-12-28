from io import BytesIO
from decimal import Decimal
from jose import JWTError, jwt
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from typing import Optional

from app.db_models import TStoreCustomers, TStores, TUsers
from app.env import get_db
from app.models.store_orders import (
    CustomerStoreOrderRequest,
    StoreCustomerLoginRequest,
    StoreCustomerRegisterRequest,
    PosStoreOrderRequest,
    StoreCategoryCreateRequest,
    StoreCategoryUpdateRequest,
    StoreInventoryUpdateRequest,
    StoreProductCreateRequest,
    StoreProductUpdateRequest,
    StoreSettingsUpdateRequest,
    StoreOrderStatusRequest,
)
from app.services.store_orders_service import (
    create_customer_order,
    create_pos_order,
    get_owner_dashboard,
    get_owner_catalog as get_owner_catalog_data,
    create_owner_category,
    create_owner_product,
    get_owner_customers,
    get_owner_customer_orders,
    get_owner_order_details,
    build_catalog_import_template,
    import_owner_categories,
    import_owner_products,
    get_owner_inventory,
    get_owner_orders,
    get_owner_reports,
    get_owner_settings,
    get_owner_store,
    get_owner_stores,
    get_store_customer_orders,
    get_customer_delivery_tracking,
    get_guest_delivery_tracking,
    login_store_customer,
    register_store_customer,
    get_public_store_catalog,
    delete_owner_category,
    delete_owner_product,
    update_owner_category,
    update_owner_product,
    update_owner_inventory,
    update_owner_settings,
    update_customer_order_status,
)
from app.services.product_image_storage import save_product_image
from app.utils.token import ALGORITHM, SECRET_KEY

router = APIRouter()
bearer = HTTPBearer(auto_error=False)


def get_authenticated_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication is required.")
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )
        user_id = int(payload.get("userid", 0))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired access token.")

    user = (
        db.query(TUsers)
        .filter(
            TUsers.userid == user_id,
            TUsers.status.is_(True),
            TUsers.isactive.is_(True),
            TUsers.is_deleted.is_(False),
        )
        .first()
    )
    if user is None:
        raise HTTPException(status_code=401, detail="Active user account was not found.")
    return user


def get_authenticated_store_customer(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Customer sign-in is required.")
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )
        customer_id = int(payload.get("customer_id", 0))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired customer session.")

    if payload.get("token_type") != "store_customer":
        raise HTTPException(status_code=401, detail="Invalid customer session.")
    customer = (
        db.query(TStoreCustomers)
        .filter(
            TStoreCustomers.customer_id == customer_id,
            TStoreCustomers.is_active.is_(True),
        )
        .first()
    )
    if customer is None:
        raise HTTPException(status_code=401, detail="Active customer account was not found.")
    return customer


def get_optional_store_customer(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
):
    if credentials is None:
        return None
    return get_authenticated_store_customer(credentials, db)


@router.post("/public/customer/register")
def register_customer(
    request: StoreCustomerRegisterRequest,
    db: Session = Depends(get_db),
):
    return register_store_customer(request, db)


@router.post("/public/customer/login")
def login_customer(
    request: StoreCustomerLoginRequest,
    db: Session = Depends(get_db),
):
    return login_store_customer(request, db)

@router.get("/public/stores/{store_code}/catalog")
def get_store_catalog(store_code: str, db: Session = Depends(get_db)):
    return get_public_store_catalog(store_code, db)


@router.get("/public/stores/{store_code}/delivery/quote")
def quote_customer_delivery(
    store_code: str,
    latitude: Decimal = Query(ge=Decimal("-90"), le=Decimal("90")),
    longitude: Decimal = Query(ge=Decimal("-180"), le=Decimal("180")),
    subtotal: Decimal = Query(default=Decimal("0"), ge=Decimal("0")),
    db: Session = Depends(get_db),
):
    from app.services.bizverse_delivery import integration_enabled, quote_delivery

    store = db.query(TStores).filter(
        TStores.store_code == store_code,
        TStores.is_active.is_(True),
        TStores.is_deleted.is_(False),
        TStores.visible_to_customers.is_(True),
        TStores.delivery_available.is_(True),
    ).first()
    if store is None:
        raise HTTPException(status_code=404, detail="Delivery is unavailable for this store.")
    if not integration_enabled():
        fee = float(store.delivery_charge or 0)
        free_above = float(store.free_delivery_above or 0)
        return {"customer_delivery_fee": 0 if free_above and subtotal >= Decimal(str(free_above)) else fee, "currency": "INR"}
    return quote_delivery(store, latitude, longitude)


@router.post("/public/stores/{store_code}/orders")
def place_customer_order(
    store_code: str,
    request: CustomerStoreOrderRequest,
    idempotency_key: Optional[str] = Header(default=None, alias="Idempotency-Key", min_length=8, max_length=160),
    db: Session = Depends(get_db),
    customer: TStoreCustomers | None = Depends(get_optional_store_customer),
):
    store = (
        db.query(TStores)
        .filter(
            TStores.store_code == store_code,
            TStores.is_active.is_(True),
            TStores.is_deleted.is_(False),
            TStores.visible_to_customers.is_(True),
        )
        .first()
    )
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")
    return create_customer_order(store, request, db, customer, idempotency_key)


@router.get("/public/stores/{store_code}/account/orders")
def get_customer_account_orders(
    store_code: str,
    customer: TStoreCustomers = Depends(get_authenticated_store_customer),
    db: Session = Depends(get_db),
):
    store = (
        db.query(TStores)
        .filter(
            TStores.store_code == store_code,
            TStores.is_active.is_(True),
            TStores.is_deleted.is_(False),
            TStores.visible_to_customers.is_(True),
        )
        .first()
    )
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")
    return {"data": get_store_customer_orders(store, customer, db)}


@router.get("/public/stores/{store_code}/account/orders/{order_number}/delivery")
def get_customer_delivery_tracking_route(
    store_code: str,
    order_number: str,
    customer: TStoreCustomers = Depends(get_authenticated_store_customer),
    db: Session = Depends(get_db),
):
    store = db.query(TStores).filter(
        TStores.store_code == store_code,
        TStores.is_active.is_(True),
        TStores.is_deleted.is_(False),
        TStores.visible_to_customers.is_(True),
    ).first()
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")
    return get_customer_delivery_tracking(store, order_number, customer, db)


@router.get("/public/stores/{store_code}/orders/{order_number}/delivery-tracking")
def get_guest_delivery_tracking_route(
    store_code: str,
    order_number: str,
    token: str = Query(min_length=20, max_length=2048),
    db: Session = Depends(get_db),
):
    store = db.query(TStores).filter(
        TStores.store_code == store_code,
        TStores.is_active.is_(True),
        TStores.is_deleted.is_(False),
        TStores.visible_to_customers.is_(True),
    ).first()
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")
    return get_guest_delivery_tracking(store, order_number, token, db)

@router.get("/stores/mine")
def get_my_stores(
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    from app.services.workforce_access import platform_user, staff_stores
    if not platform_user(user):
        return {"data": staff_stores(db, user)}
    return {"data": get_owner_stores(user, db)}


@router.get("/stores/{store_code}/catalog")
def get_owner_catalog(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return get_owner_catalog_data(store, db)


@router.post("/stores/{store_code}/products")
async def create_store_product(
    store_code: str,
    product_data: str = Form(...),
    image: Optional[UploadFile] = File(default=None),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        request = StoreProductCreateRequest.parse_raw(product_data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid product data.") from exc
    if image is not None and image.filename:
        request.image_url = await save_product_image(image)
    store = get_owner_store(store_code, user, db)
    return create_owner_product(store, request, user, db)


@router.get("/stores/{store_code}/products/import-template")
def download_store_product_import_template(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    get_owner_store(store_code, user, db)
    return StreamingResponse(
        BytesIO(build_catalog_import_template("products")),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="store_products_template.xlsx"'},
    )


@router.post("/stores/{store_code}/products/import")
def import_store_products_excel(
    store_code: str,
    file: UploadFile = File(...),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Choose an .xlsx Excel file.")
    store = get_owner_store(store_code, user, db)
    return {"data": import_owner_products(store, file.file.read(10 * 1024 * 1024 + 1), user, db)}


@router.put("/stores/{store_code}/products/{product_id}")
async def update_store_product(
    store_code: str,
    product_id: int,
    product_data: str = Form(...),
    image: Optional[UploadFile] = File(default=None),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        request = StoreProductUpdateRequest.parse_raw(product_data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid product data.") from exc
    if image is not None and image.filename:
        request.image_url = await save_product_image(image)
    store = get_owner_store(store_code, user, db)
    return update_owner_product(
        store, product_id, request.dict(exclude_unset=True), user, db
    )


@router.delete("/stores/{store_code}/products/{product_id}")
def delete_store_product(
    store_code: str,
    product_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return delete_owner_product(store, product_id, db)


@router.post("/stores/{store_code}/categories")
def create_store_category(
    store_code: str,
    request: StoreCategoryCreateRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return create_owner_category(store, request, user, db)


@router.get("/stores/{store_code}/categories/import-template")
def download_store_category_import_template(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    get_owner_store(store_code, user, db)
    return StreamingResponse(
        BytesIO(build_catalog_import_template("categories")),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="store_categories_template.xlsx"'},
    )


@router.post("/stores/{store_code}/categories/import")
def import_store_categories_excel(
    store_code: str,
    file: UploadFile = File(...),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Choose an .xlsx Excel file.")
    store = get_owner_store(store_code, user, db)
    return {"data": import_owner_categories(store, file.file.read(10 * 1024 * 1024 + 1), user, db)}


@router.put("/stores/{store_code}/categories/{category_id}")
def update_store_category(
    store_code: str,
    category_id: int,
    request: StoreCategoryUpdateRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return update_owner_category(
        store, category_id, request.dict(exclude_unset=True), user, db
    )


@router.delete("/stores/{store_code}/categories/{category_id}")
def delete_store_category(
    store_code: str,
    category_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return delete_owner_category(store, category_id, db)


@router.get("/stores/{store_code}/dashboard")
def get_store_dashboard(
    store_code: str,
    days: int = Query(default=7, ge=1, le=30),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    result = get_owner_dashboard(store, days, db)
    if user.role_id == 3 and "pharmacy" in result:
        result["pharmacy"].pop("salary_expense", None)
    return result


@router.get("/stores/{store_code}/inventory")
def get_store_inventory(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return get_owner_inventory(store, db)


@router.put("/stores/{store_code}/inventory/{product_id}")
def update_store_inventory(
    store_code: str,
    product_id: int,
    request: StoreInventoryUpdateRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return update_owner_inventory(
        store,
        product_id,
        request.stock_quantity,
        request.reorder_level,
        db,
    )


@router.get("/stores/{store_code}/orders")
def get_store_orders(
    store_code: str,
    status: str = Query(default=None, pattern="^(NEW|COMPLETED|CANCELLED)$"),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return {"data": get_owner_orders(store, status, db)}


@router.get("/stores/{store_code}/orders/{order_id}")
def get_store_order_details(
    store_code: str,
    order_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return {"data": get_owner_order_details(store, order_id, db)}


@router.post("/stores/{store_code}/orders/{order_id}/delivery/sync")
def synchronize_store_delivery_order(
    store_code: str,
    order_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    from app.services.bizverse_delivery import sync_delivery_order
    from app.db_models import TStoreOrders

    store = get_owner_store(store_code, user, db)
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.order_id == order_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.fulfillment_type == "DELIVERY",
    ).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Delivery order not found.")
    response = sync_delivery_order(order, store)
    db.commit()
    return response


@router.get("/stores/{store_code}/orders/{order_id}/delivery")
def get_store_delivery_status(
    store_code: str,
    order_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    from app.services.bizverse_delivery import refresh_delivery_status
    from app.db_models import TStoreOrders

    store = get_owner_store(store_code, user, db)
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.order_id == order_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.fulfillment_type == "DELIVERY",
    ).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Delivery order not found.")
    response = refresh_delivery_status(order)
    if order.delivery_request_id:
        from app.services.bizverse_delivery import _otp, integration_enabled

        if integration_enabled():
            response["pickup_code"] = _otp(order.order_number, "pickup")
    if response.get("state") == "DELIVERED" and order.status == "NEW":
        from app.services.store_orders_service import complete_delivery_order

        complete_delivery_order(store, order.order_id, db)
    else:
        db.commit()
    return response


@router.post("/stores/{store_code}/orders/{order_id}/delivery/cancel")
def retry_store_delivery_cancellation(
    store_code: str,
    order_id: int,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    from app.services.bizverse_delivery import cancel_delivery
    from app.db_models import TStoreOrders

    store = get_owner_store(store_code, user, db)
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.order_id == order_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.fulfillment_type == "DELIVERY",
        TStoreOrders.status == "CANCELLED",
    ).first()
    if order is None:
        raise HTTPException(status_code=409, detail="Only cancelled delivery orders can retry delivery cancellation.")
    cancel_delivery(order, "BizVerse order cancellation retry")
    db.commit()
    return {"state": order.delivery_state}


@router.get("/stores/{store_code}/customers")
def get_store_customers(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return {"data": get_owner_customers(store, db)}


@router.get("/stores/{store_code}/customers/{customer_mobile}/orders")
def get_owner_customer_orders_route(
    store_code: str,
    customer_mobile: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return {"data": get_owner_customer_orders(store, customer_mobile, db)}


@router.get("/stores/{store_code}/reports")
def get_store_reports(
    store_code: str,
    days: int = Query(default=7, ge=1, le=365),
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return get_owner_reports(store, days, db)


@router.get("/stores/{store_code}/settings")
def get_store_settings(
    store_code: str,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return get_owner_settings(store)


@router.put("/stores/{store_code}/settings")
def update_store_settings(
    store_code: str,
    request: StoreSettingsUpdateRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return update_owner_settings(store, request.dict(exclude_unset=True), db)


@router.post("/stores/{store_code}/pos-orders")
def create_pos_bill(
    store_code: str,
    request: PosStoreOrderRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return create_pos_order(store, request, user, db)


@router.patch("/stores/{store_code}/orders/{order_id}")
def update_order_status(
    store_code: str,
    order_id: int,
    request: StoreOrderStatusRequest,
    user: TUsers = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    store = get_owner_store(store_code, user, db)
    return update_customer_order_status(
        store,
        order_id,
        request.status,
        db,
        request.payment_method or "CASH",
    )
