from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from io import BytesIO
import json
import hashlib
import logging
from typing import Optional, Union
from uuid import uuid4
import zipfile

import bcrypt
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill

from fastapi import HTTPException
from sqlalchemy import and_, case, func, literal_column, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.services.pharmacy import stock_by_product, Medicine
from app.db_models import (
    TCategory,
    TMasters,
    TProducts,
    TStoreOrderItems,
    TStoreOrders,
    TStoreCategories,
    TStoreCustomers,
    TStoreProductDetails,
    TStoreProducts,
    TStores,
    TUsers,
)
from app.models.store_orders import (
    CustomerStoreOrderRequest,
    StoreCustomerLoginRequest,
    StoreCustomerRegisterRequest,
    PosStoreOrderRequest,
    StoreCategoryCreateRequest,
    StoreCategoryUpdateRequest,
    StoreProductCreateRequest,
    StoreProductUpdateRequest,
)

_CENT = Decimal("0.01")
logger = logging.getLogger(__name__)


def _money(value: Decimal) -> Decimal:
    return value.quantize(_CENT, rounding=ROUND_HALF_UP)


def _primary_product_image(value):
    if not value:
        return None
    if isinstance(value, list):
        images = value
    else:
        try:
            decoded = json.loads(value)
            images = decoded if isinstance(decoded, list) else [decoded]
        except (TypeError, ValueError):
            images = [value]
    return images[0] if images else None


def _store_customer_session(customer: TStoreCustomers):
    from app.utils.token import create_access_token

    token = create_access_token(
        {
            "customer_id": customer.customer_id,
            "token_type": "store_customer",
        }
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "customer": {
            "customer_id": customer.customer_id,
            "display_name": customer.display_name,
            "mobile": customer.mobile,
        },
    }


def register_store_customer(request: StoreCustomerRegisterRequest, db: Session):
    mobile = request.mobile.strip()
    display_name = request.display_name.strip()
    if len(request.password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Password must be at most 72 bytes.")
    if not display_name:
        raise HTTPException(status_code=422, detail="Enter your name.")

    customer = db.query(TStoreCustomers).filter(TStoreCustomers.mobile == mobile).first()
    if customer is not None and customer.password_hash:
        raise HTTPException(status_code=409, detail="An account already exists for this mobile number.")

    password_hash = bcrypt.hashpw(request.password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
    if customer is None:
        customer = TStoreCustomers(
            mobile=mobile,
            display_name=display_name,
            password_hash=password_hash,
            is_active=True,
        )
        db.add(customer)
    else:
        customer.display_name = display_name
        customer.password_hash = password_hash
        customer.is_active = True

    try:
        db.commit()
        db.refresh(customer)
    except Exception:
        db.rollback()
        raise
    return _store_customer_session(customer)


def login_store_customer(request: StoreCustomerLoginRequest, db: Session):
    if len(request.password.encode("utf-8")) > 72:
        raise HTTPException(status_code=401, detail="Mobile number or password is incorrect.")
    customer = (
        db.query(TStoreCustomers)
        .filter(
            TStoreCustomers.mobile == request.mobile.strip(),
            TStoreCustomers.is_active.is_(True),
        )
        .first()
    )
    if customer is None or not customer.password_hash:
        raise HTTPException(status_code=401, detail="Mobile number or password is incorrect.")
    try:
        valid_password = bcrypt.checkpw(
            request.password.encode("utf-8"),
            customer.password_hash.encode("utf-8"),
        )
    except ValueError:
        valid_password = False
    if not valid_password:
        raise HTTPException(status_code=401, detail="Mobile number or password is incorrect.")
    return _store_customer_session(customer)

def initialize_store_catalog(store: TStores, db: Session):
    local_categories = (
        db.query(TStoreCategories)
        .filter(TStoreCategories.store_id == store.store_id)
        .all()
    )
    categories_by_source = {
        category.source_category_id: category
        for category in local_categories
        if category.source_category_id is not None
    }
    changed = False
    source_categories = (
        db.query(TCategory)
        .filter(TCategory.is_active.is_(True), TCategory.is_deleted.is_(False))
        .all()
    )
    for category in source_categories:
        if category.category_id not in categories_by_source:
            local_category = TStoreCategories(
                store_id=store.store_id,
                source_category_id=category.category_id,
                category_name=category.category_name,
                description=category.description,
                is_active=True,
                is_deleted=False,
            )
            db.add(local_category)
            categories_by_source[category.category_id] = local_category
            changed = True
    if changed:
        db.flush()

    source_category_ids = {
        category.category_id: local_category.store_category_id
        for category in source_categories
        if (local_category := categories_by_source.get(category.category_id))
        and not local_category.is_deleted
    }
    inventory_rows = (
        db.query(TProducts, TStoreProducts)
        .join(TStoreProducts, TStoreProducts.product_id == TProducts.product_id)
        .filter(
            TStoreProducts.store_id == store.store_id,
            TStoreProducts.is_active.is_(True),
            TStoreProducts.is_deleted.is_(False),
            TProducts.status == "active",
            TProducts.is_deleted.is_(False),
        )
        .all()
    )
    existing_details = {
        detail.product_id: detail
        for detail in db.query(TStoreProductDetails)
        .filter(TStoreProductDetails.store_id == store.store_id)
        .all()
    }
    for product, _inventory in inventory_rows:
        if product.product_id in existing_details:
            continue
        db.add(
            TStoreProductDetails(
                store_id=store.store_id,
                product_id=product.product_id,
                store_category_id=source_category_ids.get(product.category_id),
                product_name=product.product_name,
                barcode=product.barcode,
                description=product.description,
                unit=product.unit,
                purchase_price=product.purchase_price,
                selling_price=product.selling_price or Decimal("0"),
                mrp=product.mrp,
                gst_percentage=product.gst_percentage or Decimal("0"),
                tax_inclusive=bool(product.tax_inclusive),
                available_online=bool(product.available_online),
                featured_product=bool(product.featured_product),
                is_active=True,
                is_deleted=False,
            )
        )
        changed = True
    if changed:
        db.commit()


def _business_codes(stores, db: Session):
    ids = {store.business_type for store in stores if getattr(store, "business_type", None)}
    if not ids:
        return {}
    return {
        key: code.strip().upper()
        for key, code in db.query(TMasters.master_id, TMasters.master_code)
        .filter(TMasters.master_type_id == 18, TMasters.master_id.in_(ids)).all()
    }


def _is_pharmacy(store, db: Session):
    return _business_codes([store], db).get(store.business_type) == "PHARMACY"


def _check_sale_enabled(store, db: Session):
    if _is_pharmacy(store, db):
        raise HTTPException(status_code=409, detail="Pharmacy dispensing is not enabled for this store.")


def get_public_store_catalog(store_code: str, db: Session, public_only: bool = True):
    store_query = db.query(TStores).filter(
        TStores.store_code == store_code,
        TStores.is_active.is_(True),
        TStores.is_deleted.is_(False),
    )
    if public_only:
        store_query = store_query.filter(TStores.visible_to_customers.is_(True))
    store = store_query.first()
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")

    business_code = _business_codes([store], db).get(store.business_type)
    product_filters = [
        TStoreProducts.store_id == store.store_id,
        TStoreProducts.is_active.is_(True),
        TStoreProducts.is_deleted.is_(False),
        TProducts.status == "active",
        TProducts.is_deleted.is_(False),
        or_(
            TStoreProductDetails.store_product_detail_id.is_(None),
            and_(
                TStoreProductDetails.is_active.is_(True),
                TStoreProductDetails.is_deleted.is_(False),
            ),
        ),
    ]
    if public_only:
        product_filters.append(
            or_(
                TStoreProductDetails.available_online.is_(True),
                and_(
                    TStoreProductDetails.store_product_detail_id.is_(None),
                    TProducts.available_online.is_(True),
                ),
            )
        )
    rows = (
        db.query(
            TProducts,
            TStoreProducts,
            TCategory,
            TStoreProductDetails,
            TStoreCategories,
        )
        .join(
            TStoreProducts,
            TStoreProducts.product_id == TProducts.product_id,
        )
        .outerjoin(TCategory, TCategory.category_id == TProducts.category_id)
        .outerjoin(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id == TProducts.product_id,
            ),
        )
        .outerjoin(
            TStoreCategories,
            and_(
                TStoreCategories.store_category_id
                == TStoreProductDetails.store_category_id,
                TStoreCategories.store_id == store.store_id,
                TStoreCategories.is_active.is_(True),
                TStoreCategories.is_deleted.is_(False),
            ),
        )
        .filter(*product_filters)
        .order_by(
            func.coalesce(TStoreProductDetails.product_name, TProducts.product_name)
        )
        .all()
    )

    sales_by_product = dict(
        db.query(
            TStoreOrderItems.product_id,
            func.sum(TStoreOrderItems.quantity),
        )
        .join(TStoreOrders, TStoreOrders.order_id == TStoreOrderItems.order_id)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.status != "CANCELLED",
        )
        .group_by(TStoreOrderItems.product_id)
        .all()
    )

    products = []
    category_items_by_id = {}
    categories_by_source_id = {}
    store_categories = (
        db.query(TStoreCategories)
        .filter(
            TStoreCategories.store_id == store.store_id,
            TStoreCategories.is_active.is_(True),
            TStoreCategories.is_deleted.is_(False),
        )
        .all()
    )
    for category in store_categories:
        category_items_by_id[category.store_category_id] = {
            "store_category_id": category.store_category_id,
            "name": category.category_name,
            "product_count": 0,
        }
        if category.source_category_id is not None:
            categories_by_source_id[category.source_category_id] = category

    for product, inventory, global_category, details, store_category in rows:
        category_name = (
            store_category.category_name
            if store_category
            else global_category.category_name
            if details is None and global_category
            else "Other"
        )
        category_id = (
            details.store_category_id
            if details
            else product.category_id
        )
        local_category = store_category
        if local_category is None and details is None and global_category is not None:
            local_category = categories_by_source_id.get(global_category.category_id)
            if local_category is not None:
                category_name = local_category.category_name
                category_id = local_category.store_category_id

        category_key = local_category.store_category_id if local_category else category_id
        category_item = category_items_by_id.setdefault(
            category_key,
            {
                "store_category_id": category_key,
                "name": category_name,
                "product_count": 0,
            },
        )
        category_item["product_count"] += 1
        products.append(
            {
                "product_id": product.product_id,
                "product_name": details.product_name if details else product.product_name,
                "barcode": details.barcode if details else product.barcode,
                "description": details.description if details else product.description,
                "category_id": category_id,
                "category_name": category_name,
                "unit": details.unit if details else product.unit,
                "selling_price": float(
                    (details.selling_price if details else product.selling_price) or 0
                ),
                "mrp": float((details.mrp if details else product.mrp) or 0),
                "discount_percentage": float(product.discount_percentage or 0),
                "gst_percentage": float(
                    (details.gst_percentage if details else product.gst_percentage) or 0
                ),
                "tax_inclusive": bool(
                    details.tax_inclusive if details else product.tax_inclusive
                ),
                "available_online": bool(
                    details.available_online if details else product.available_online
                ),
                "available_quantity": float(inventory.available_quantity or 0),
                "featured": bool(
                    details.featured_product if details else product.featured_product
                ),
                "created_at": (
                    details.created_date if details else product.created_date
                ),
                "units_sold": float(sales_by_product.get(product.product_id, 0) or 0),
                "image_url": _primary_product_image(product.product_images),
            }
        )

    if business_code == "PHARMACY":
        from app.databasemodels.pharmacy_categories import PharmacyCategory
        totals = stock_by_product(db, store.store_id)
        medicines_by_product = {
            row["medicine"].product_id: row["medicine"] for row in totals.values()
        }
        pharmacy_categories = {
            category.id: category for category in db.query(PharmacyCategory)
                .filter(PharmacyCategory.store_id == store.store_id).all()
        }
        pharmacy_counts = {}
        # The generic store catalog can contain historical retail products.
        # A pharmacy storefront only publishes products linked to its medicine master.
        products = [item for item in products if item["product_id"] in medicines_by_product]
        for item in products:
            med = medicines_by_product[item["product_id"]]
            row = totals[item["product_id"]]
            category = pharmacy_categories.get(med.pharmacy_category_id)
            if not category:
                continue
            item.update(medicine_id=med.id, available_quantity=row["available"],
                        generic_name=med.generic_name, manufacturer=med.manufacturer,
                        composition=med.composition, strength=med.strength,
                        dosage_form=med.dosage_form, prescription=med.prescription,
                        category_id=category.id, category_name=category.name)
            pharmacy_counts[category.id] = pharmacy_counts.get(category.id,0)+1
        products = [item for item in products if "medicine_id" in item]
        category_items_by_id = {
            key: {"store_category_id":key,"name":category.name,
                  "product_count":pharmacy_counts.get(key,0)}
            for key,category in pharmacy_categories.items()
            if pharmacy_counts.get(key,0)>0
        }

    return {
        "store": {
            "store_name": store.display_name or store.store_name,
            "store_code": store.store_code,
            "business_type_code": business_code,
            "description": store.description,
            "city": store.city,
            "address": ", ".join(
                part for part in (store.address_line1, store.area, store.city) if part
            ),
            "operating_hours": store.operating_hours,
            "pickup_available": bool(store.pickup_available),
            "pharmacy_orders": business_code == "PHARMACY" and bool(store.accept_online_orders),
            "accept_online_orders": business_code != "PHARMACY" and bool(store.accept_online_orders),
            "minimum_order": float(store.minimum_order or 0),
            "delivery_available": bool(store.delivery_available),
            "delivery_tracking_enabled": __import__("app.services.bizverse_delivery", fromlist=["integration_enabled"]).integration_enabled(),
            "delivery_charge": float(store.delivery_charge or 0),
            "free_delivery_above": float(store.free_delivery_above or 0),
        },
        "categories": sorted(
            category_items_by_id.values(), key=lambda category: category["name"].lower()
        ),
        "products": products,
    }


def get_public_customer_order(
    store: TStores,
    order_number: str,
    customer_mobile: str,
    db: Session,
):
    order = (
        db.query(TStoreOrders)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.order_source == "CUSTOMER",
            TStoreOrders.order_number == order_number.strip(),
            TStoreOrders.customer_mobile == customer_mobile.strip(),
        )
        .first()
    )
    if order is None:
        raise HTTPException(
            status_code=404,
            detail="No order was found for those details.",
        )

    items = (
        db.query(TStoreOrderItems)
        .filter(TStoreOrderItems.order_id == order.order_id)
        .all()
    )
    return {
        "order_id": order.order_id,
        "order_number": order.order_number,
        "customer_name": order.customer_name,
        "status": order.status,
        "fulfillment_type": order.fulfillment_type,
        "scheduled_for": order.scheduled_for,
        "delivery_address": order.delivery_address,
        "delivery_provider": order.delivery_provider,
        "delivery_state": order.delivery_state,
        "delivery_fee": float(order.delivery_fee or 0),
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount or 0),
        "tax_amount": float(order.tax_amount or 0),
        "total_amount": float(order.total_amount),
        "created_date": order.created_date,
        "items": [
            {
                "product_name": item.product_name,
                "quantity": float(item.quantity),
                "unit_price": float(item.unit_price),
                "gst_percentage": float(item.gst_percentage or 0),
                "line_total": float(item.line_total),
            }
            for item in items
        ],
    }


def get_store_customer_orders(store: TStores, customer: TStoreCustomers, db: Session):
    orders = (
        db.query(TStoreOrders)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.customer_id == customer.customer_id,
            TStoreOrders.order_source == "CUSTOMER",
        )
        .order_by(TStoreOrders.created_date.desc())
        .all()
    )
    return [
        get_public_customer_order(store, order.order_number, customer.mobile, db)
        for order in orders
    ]


def get_customer_delivery_tracking(store: TStores, order_number: str, customer: TStoreCustomers, db: Session):
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.customer_id == customer.customer_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.order_number == order_number,
        TStoreOrders.fulfillment_type == "DELIVERY",
    ).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Delivery order not found")
    from app.services.bizverse_delivery import customer_tracking

    tracking = customer_tracking(order)
    if tracking.get("state"):
        order.delivery_state = tracking["state"]
        if tracking["state"] == "DELIVERED" and order.status == "NEW":
            complete_delivery_order(store, order.order_id, db)
        else:
            db.commit()
    return tracking


def get_guest_delivery_tracking(store: TStores, order_number: str, token: str, db: Session):
    from app.services.bizverse_delivery import customer_tracking, validate_customer_tracking_token

    if not validate_customer_tracking_token(token, order_number, store.store_code):
        raise HTTPException(status_code=401, detail="Delivery tracking link is invalid or expired.")
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.order_number == order_number,
        TStoreOrders.fulfillment_type == "DELIVERY",
    ).first()
    if order is None:
        raise HTTPException(status_code=404, detail="Delivery order not found.")
    tracking = customer_tracking(order)
    if tracking.get("state"):
        order.delivery_state = tracking["state"]
        if tracking["state"] == "DELIVERED" and order.status == "NEW":
            complete_delivery_order(store, order.order_id, db)
        else:
            db.commit()
    return tracking


def complete_delivery_order(store: TStores, order_id: int, db: Session) -> None:
    order = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.order_id == order_id,
        TStoreOrders.order_source == "CUSTOMER",
        TStoreOrders.fulfillment_type == "DELIVERY",
    ).with_for_update().first()
    if order is None or order.delivery_state != "DELIVERED":
        raise HTTPException(status_code=409, detail="Only a verified delivered order can be completed.")
    if order.status == "COMPLETED":
        return
    if order.status != "NEW":
        raise HTTPException(status_code=409, detail="Order cannot be completed in its current state.")
    items = db.query(TStoreOrderItems).filter(TStoreOrderItems.order_id == order.order_id).all()
    inventories = {}
    for item in items:
        inventory = db.query(TStoreProducts).filter(
            TStoreProducts.store_id == store.store_id,
            TStoreProducts.product_id == item.product_id,
        ).with_for_update().first()
        if inventory is None:
            raise HTTPException(status_code=409, detail="Order inventory could not be reconciled.")
        inventories[item.product_id] = inventory
    for item in items:
        inventory = inventories[item.product_id]
        quantity = Decimal(str(item.quantity))
        inventory.reserved_quantity = max(Decimal("0"), Decimal(str(inventory.reserved_quantity or 0)) - quantity)
        inventory.stock_quantity = Decimal(str(inventory.stock_quantity or 0)) - quantity
    # Delivery confirmation completes fulfilment; payment reconciliation remains separate.
    order.status = "COMPLETED"
    db.commit()

def get_owner_catalog(store: TStores, db: Session):
    initialize_store_catalog(store, db)
    catalog = get_public_store_catalog(store.store_code, db, public_only=False)
    catalog["categories"] = get_owner_categories(store, db)
    purchase_prices = dict(
        db.query(
            TStoreProductDetails.product_id,
            func.coalesce(
                TStoreProductDetails.purchase_price,
                TProducts.purchase_price,
                0,
            ),
        )
        .join(TProducts, TProducts.product_id == TStoreProductDetails.product_id)
        .filter(
            TStoreProductDetails.store_id == store.store_id,
            TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False),
        )
        .all()
    )
    for product in catalog["products"]:
        product["purchase_price"] = float(
            purchase_prices.get(product["product_id"], 0) or 0
        )
    return catalog


def get_owner_categories(store: TStores, db: Session):
    initialize_store_catalog(store, db)
    rows = (
        db.query(
            TStoreCategories,
            func.count(TStoreProductDetails.store_product_detail_id),
        )
        .outerjoin(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.store_category_id
                == TStoreCategories.store_category_id,
                TStoreProductDetails.is_active.is_(True),
                TStoreProductDetails.is_deleted.is_(False),
            ),
        )
        .filter(
            TStoreCategories.store_id == store.store_id,
            TStoreCategories.is_active.is_(True),
            TStoreCategories.is_deleted.is_(False),
        )
        .group_by(TStoreCategories.store_category_id)
        .order_by(TStoreCategories.category_name)
        .all()
    )
    return [
        {
            "store_category_id": category.store_category_id,
            "name": category.category_name,
            "description": category.description,
            "product_count": int(count),
            "is_system_category": category.source_category_id is not None,
        }
        for category, count in rows
    ]


def _get_store_category(
    store: TStores,
    category_id: Optional[int],
    db: Session,
    required: bool = False,
):
    if category_id is None:
        if required:
            raise HTTPException(status_code=422, detail="A category is required.")
        return None
    category = (
        db.query(TStoreCategories)
        .filter(
            TStoreCategories.store_category_id == category_id,
            TStoreCategories.store_id == store.store_id,
            TStoreCategories.is_active.is_(True),
            TStoreCategories.is_deleted.is_(False),
        )
        .first()
    )
    if category is None:
        raise HTTPException(status_code=404, detail="Store category not found.")
    return category


def create_owner_category(
    store: TStores,
    request: StoreCategoryCreateRequest,
    user: TUsers,
    db: Session,
):
    name = request.category_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Category name cannot be empty.")
    duplicate = (
        db.query(TStoreCategories)
        .filter(
            TStoreCategories.store_id == store.store_id,
            func.lower(TStoreCategories.category_name) == name.lower(),
            TStoreCategories.is_deleted.is_(False),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="This store already has that category.")
    category = TStoreCategories(
        store_id=store.store_id,
        category_name=name,
        description=request.description,
        is_active=True,
        is_deleted=False,
        created_by=user.userid,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return {
        "store_category_id": category.store_category_id,
        "name": category.category_name,
        "description": category.description,
        "product_count": 0,
        "is_system_category": False,
    }


def update_owner_category(
    store: TStores,
    category_id: int,
    changes: dict,
    user: TUsers,
    db: Session,
):
    category = _get_store_category(store, category_id, db)
    if "category_name" in changes and changes["category_name"] is not None:
        name = changes["category_name"].strip()
        if not name:
            raise HTTPException(status_code=422, detail="Category name cannot be empty.")
        duplicate = (
            db.query(TStoreCategories)
            .filter(
                TStoreCategories.store_id == store.store_id,
                TStoreCategories.store_category_id != category_id,
                func.lower(TStoreCategories.category_name) == name.lower(),
                TStoreCategories.is_deleted.is_(False),
            )
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=409, detail="This store already has that category.")
        category.category_name = name
    if "description" in changes:
        category.description = changes["description"]
    category.modified_by = user.userid
    db.commit()
    db.refresh(category)
    product_count = (
        db.query(func.count(TStoreProductDetails.store_product_detail_id))
        .filter(
            TStoreProductDetails.store_id == store.store_id,
            TStoreProductDetails.store_category_id == category_id,
            TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False),
        )
        .scalar()
    )
    return {
        "store_category_id": category.store_category_id,
        "name": category.category_name,
        "description": category.description,
        "product_count": int(product_count or 0),
        "is_system_category": category.source_category_id is not None,
    }


def delete_owner_category(store: TStores, category_id: int, db: Session):
    category = _get_store_category(store, category_id, db)
    product_count = (
        db.query(func.count(TStoreProductDetails.store_product_detail_id))
        .filter(
            TStoreProductDetails.store_id == store.store_id,
            TStoreProductDetails.store_category_id == category_id,
            TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False),
        )
        .scalar()
    )
    if product_count:
        raise HTTPException(
            status_code=409,
            detail="Move the store's products to another category before deleting it.",
        )
    category.is_active = False
    category.is_deleted = True
    db.commit()
    return {"store_category_id": category_id, "deleted": True}


def _get_store_product(
    store: TStores,
    product_id: int,
    db: Session,
):
    row = (
        db.query(TProducts, TStoreProducts, TStoreProductDetails)
        .join(
            TStoreProducts,
            and_(
                TStoreProducts.store_id == store.store_id,
                TStoreProducts.product_id == TProducts.product_id,
            ),
        )
        .join(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id == TProducts.product_id,
            ),
        )
        .filter(
            TProducts.product_id == product_id,
            TStoreProducts.is_active.is_(True),
            TStoreProducts.is_deleted.is_(False),
            TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False),
        )
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Store product not found.")
    return row


def _store_product_response(
    product: TProducts,
    inventory: TStoreProducts,
    details: TStoreProductDetails,
):
    return {
        "product_id": product.product_id,
        "product_name": details.product_name,
        "category_id": details.store_category_id,
        "barcode": details.barcode,
        "description": details.description,
        "unit": details.unit,
        "purchase_price": float(details.purchase_price or 0),
        "selling_price": float(details.selling_price or 0),
        "mrp": float(details.mrp or 0),
        "gst_percentage": float(details.gst_percentage or 0),
        "tax_inclusive": bool(details.tax_inclusive),
        "available_online": bool(details.available_online),
        "available_quantity": float(inventory.available_quantity or 0),
        "image_url": _primary_product_image(product.product_images),
    }


def create_owner_product(
    store: TStores,
    request: StoreProductCreateRequest,
    user: TUsers,
    db: Session,
    *, commit: bool = True,
):
    if commit:
        initialize_store_catalog(store, db)
    name = request.product_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Product name cannot be empty.")
    duplicate = (
        db.query(TStoreProductDetails)
        .filter(
            TStoreProductDetails.store_id == store.store_id,
            func.lower(TStoreProductDetails.product_name) == name.lower(),
            TStoreProductDetails.is_deleted.is_(False),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="This store already has that product.")
    if request.barcode:
        duplicate_barcode = (
            db.query(TStoreProductDetails)
            .filter(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.barcode == request.barcode,
                TStoreProductDetails.is_deleted.is_(False),
            )
            .first()
        )
        if duplicate_barcode:
            raise HTTPException(status_code=409, detail="This store already uses that barcode.")
    category = _get_store_category(store, request.category_id, db)
    code = f"STORE-{store.store_id}-{uuid4().hex.upper()}"
    product = TProducts(
        product_name=name,
        product_code=code,
        sku=code,
        selling_price=request.selling_price,
        mrp=request.mrp,
        gst_percentage=request.gst_percentage,
        tax_inclusive=request.tax_inclusive,
        available_online=request.available_online,
        product_images=json.dumps([request.image_url] if request.image_url else []),
        status="active",
        is_deleted=False,
        is_store_local=True,
        created_by=user.userid,
    )
    try:
        db.add(product)
        db.flush()
        inventory = TStoreProducts(
            store_id=store.store_id,
            product_id=product.product_id,
            stock_quantity=request.opening_stock,
            reserved_quantity=Decimal("0"),
            available_quantity=request.opening_stock,
            reorder_level=request.reorder_level,
            is_active=True,
            is_deleted=False,
            created_by=user.userid,
        )
        details = TStoreProductDetails(
            store_id=store.store_id,
            product_id=product.product_id,
            store_category_id=category.store_category_id if category else None,
            product_name=name,
            barcode=request.barcode,
            description=request.description,
            unit=request.unit,
            purchase_price=request.purchase_price,
            selling_price=request.selling_price,
            mrp=request.mrp,
            gst_percentage=request.gst_percentage,
            tax_inclusive=request.tax_inclusive,
            available_online=request.available_online,
            is_active=True,
            is_deleted=False,
            created_by=user.userid,
        )
        db.add_all([inventory, details])
        if commit:
            db.commit()
        else:
            db.flush()
        db.refresh(product)
        db.refresh(inventory)
        db.refresh(details)
    except Exception:
        db.rollback()
        raise
    return _store_product_response(product, inventory, details)



def _excel_cell_text(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def _excel_boolean(value, default: bool):
    if value is None or str(value).strip() == "":
        return default
    if isinstance(value, bool):
        return value
    normalized = str(value).strip().lower()
    if normalized in {"true", "yes", "y", "1", "enabled"}:
        return True
    if normalized in {"false", "no", "n", "0", "disabled"}:
        return False
    raise ValueError("Use TRUE or FALSE for this value.")


def _read_catalog_excel_rows(file_bytes: bytes, required_headers: set[str]):
    if not file_bytes or len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Excel files must be smaller than 10 MB.")
    try:
        with zipfile.ZipFile(BytesIO(file_bytes)) as archive:
            if sum(entry.file_size for entry in archive.infolist()) > 50 * 1024 * 1024:
                raise HTTPException(status_code=400, detail="This Excel file is too large to import.")
        workbook = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Upload a valid .xlsx Excel workbook.") from exc

    try:
        sheet = workbook.active
        if (sheet.max_row or 0) > 2001 or (sheet.max_column or 0) > 40:
            raise HTTPException(status_code=400, detail="Excel imports are limited to 2,000 rows and 40 columns.")
        values = sheet.iter_rows(values_only=True)
        header_row = next(values, None)
        if not header_row:
            raise HTTPException(status_code=400, detail="The Excel sheet is empty.")
        headers = [" ".join(str(value or "").strip().lower().replace("_", " ").split()) for value in header_row]
        missing = required_headers - set(headers)
        if missing:
            raise HTTPException(
                status_code=400,
                detail="Missing required Excel columns: " + ", ".join(sorted(missing)),
            )
        rows = []
        for row_number, cells in enumerate(values, start=2):
            if not any(cell is not None and str(cell).strip() for cell in cells):
                continue
            row = {
                header: cells[index] if index < len(cells) else None
                for index, header in enumerate(headers)
                if header
            }
            rows.append((row_number, row))
        if not rows:
            raise HTTPException(status_code=400, detail="The Excel sheet has no product or category rows.")
        return rows
    finally:
        workbook.close()


def import_owner_categories(store: TStores, file_bytes: bytes, user: TUsers, db: Session):
    rows = _read_catalog_excel_rows(file_bytes, {"category name"})
    imported = 0
    errors = []
    for row_number, row in rows:
        try:
            request = StoreCategoryCreateRequest(
                category_name=_excel_cell_text(row.get("category name")),
                description=_excel_cell_text(row.get("description")) or None,
            )
            create_owner_category(store, request, user, db)
            imported += 1
        except (HTTPException, ValueError) as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            errors.append({"row": row_number, "detail": detail})
    return {"imported": imported, "total_rows": len(rows), "errors": errors}


def import_owner_products(store: TStores, file_bytes: bytes, user: TUsers, db: Session):
    rows = _read_catalog_excel_rows(file_bytes, {"product name", "selling price"})
    categories = {
        category.category_name.strip().lower(): category.store_category_id
        for category in db.query(TStoreCategories).filter(
            TStoreCategories.store_id == store.store_id,
            TStoreCategories.is_active.is_(True),
            TStoreCategories.is_deleted.is_(False),
        ).all()
    }
    imported = 0
    errors = []
    for row_number, row in rows:
        try:
            category_name = _excel_cell_text(row.get("category"))
            category_id = None
            if category_name:
                category_id = categories.get(category_name.lower())
                if category_id is None:
                    raise ValueError(f"Category '{category_name}' was not found. Import or create it first.")
            request = StoreProductCreateRequest(
                product_name=_excel_cell_text(row.get("product name")),
                category_id=category_id,
                barcode=_excel_cell_text(row.get("barcode")) or None,
                unit=_excel_cell_text(row.get("unit")) or None,
                description=_excel_cell_text(row.get("description")) or None,
                purchase_price=row.get("purchase price") if row.get("purchase price") not in (None, "") else None,
                selling_price=row.get("selling price"),
                mrp=row.get("mrp") if row.get("mrp") not in (None, "") else None,
                gst_percentage=row.get("gst %") if row.get("gst %") not in (None, "") else 0,
                tax_inclusive=_excel_boolean(row.get("tax inclusive"), False),
                available_online=_excel_boolean(row.get("available online"), True),
                opening_stock=row.get("opening stock") if row.get("opening stock") not in (None, "") else 0,
                reorder_level=row.get("reorder level") if row.get("reorder level") not in (None, "") else 0,
            )
            create_owner_product(store, request, user, db)
            imported += 1
        except (HTTPException, ValueError) as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            errors.append({"row": row_number, "detail": detail})
    return {"imported": imported, "total_rows": len(rows), "errors": errors}


def build_catalog_import_template(kind: str) -> bytes:
    if kind == "products":
        title = "Products"
        headers = [
            "Product Name", "Category", "Barcode", "Unit", "Description",
            "Purchase Price", "Selling Price", "MRP", "GST %", "Tax Inclusive",
            "Available Online", "Opening Stock", "Reorder Level",
        ]
    else:
        title = "Categories"
        headers = ["Category Name", "Description"]
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = title
    sheet.append(headers)
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = sheet.dimensions
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="087C4F")
        sheet.column_dimensions[cell.column_letter].width = max(16, min(30, len(str(cell.value)) + 5))
    notes = workbook.create_sheet("Instructions")
    notes.append([f"{title} import template"])
    if kind == "products":
        notes.append(["Product Name and Selling Price are required."])
        notes.append(["Category must match a category already created for this store."])
        notes.append(["Use TRUE or FALSE for Tax Inclusive and Available Online."])
    else:
        notes.append(["Category Name is required. Duplicate names are reported as row errors."])
    notes.column_dimensions["A"].width = 76
    output = BytesIO()
    workbook.save(output)
    workbook.close()
    return output.getvalue()


def _guard_batch_stock(store, product_id, db):
    if _is_pharmacy(store, db) and db.query(Medicine.id).filter_by(
        store_id=store.store_id, product_id=product_id
    ).first():
        raise HTTPException(409, "Manage this medicine through pharmacy batches.")


def update_owner_product(
    store: TStores,
    product_id: int,
    changes: dict,
    user: TUsers,
    db: Session,
):
    if set(changes) != {"image_url"}:
        _guard_batch_stock(store, product_id, db)
    initialize_store_catalog(store, db)
    product, inventory, details = _get_store_product(store, product_id, db)
    if "image_url" in changes:
        image_url = changes.pop("image_url")
        product.product_images = json.dumps([image_url] if image_url else [])
    if "product_name" in changes and changes["product_name"] is not None:
        name = changes["product_name"].strip()
        if not name:
            raise HTTPException(status_code=422, detail="Product name cannot be empty.")
        duplicate = (
            db.query(TStoreProductDetails)
            .filter(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id != product_id,
                func.lower(TStoreProductDetails.product_name) == name.lower(),
                TStoreProductDetails.is_deleted.is_(False),
            )
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=409, detail="This store already has that product.")
    if "barcode" in changes and changes["barcode"]:
        duplicate_barcode = (
            db.query(TStoreProductDetails)
            .filter(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id != product_id,
                TStoreProductDetails.barcode == changes["barcode"],
                TStoreProductDetails.is_deleted.is_(False),
            )
            .first()
        )
        if duplicate_barcode:
            raise HTTPException(status_code=409, detail="This store already uses that barcode.")
    if "category_id" in changes:
        category = _get_store_category(store, changes["category_id"], db)
        details.store_category_id = category.store_category_id if category else None
        changes.pop("category_id")
    for field, value in changes.items():
        setattr(details, field, value)
    details.modified_by = user.userid
    db.commit()
    db.refresh(inventory)
    db.refresh(details)
    return _store_product_response(product, inventory, details)


def delete_owner_product(store: TStores, product_id: int, db: Session):
    _guard_batch_stock(store, product_id, db)
    initialize_store_catalog(store, db)
    _product, inventory, details = _get_store_product(store, product_id, db)
    if Decimal(str(inventory.reserved_quantity or 0)) > 0:
        raise HTTPException(
            status_code=409,
            detail="This product has reserved stock for an active order and cannot be deleted yet.",
        )
    inventory.is_active = False
    inventory.is_deleted = True
    details.is_active = False
    details.is_deleted = True
    db.commit()
    return {"product_id": product_id, "deleted": True}


def get_owner_stores(user: TUsers, db: Session):
    query = db.query(TStores).filter(
        TStores.is_active.is_(True),
        TStores.is_deleted.is_(False),
    )
    role_name = (user.role_master.role_name or "").strip().upper().replace("_", " ")
    if user.role_id in (1, 2, 3):
        stores = query.order_by(TStores.store_name).all()
    elif role_name in {"SHOP OWNER", "STORE OWNER"}:
        stores = (
            query.filter(
                (TStores.store_manager_id == user.userid)
                | (func.lower(TStores.owner_email) == user.username.strip().lower())
                | (func.lower(TStores.email) == user.username.strip().lower())
                | (func.lower(TStores.username) == user.username.strip().lower())
            )
            .order_by(TStores.store_name)
            .all()
        )
    else:
        raise HTTPException(status_code=403, detail="Store owner access is required.")

    if not stores:
        raise HTTPException(status_code=403, detail="No store is assigned to this account.")
    codes = _business_codes(stores, db)
    return [
        {
            "business_type_code": codes.get(getattr(store, "business_type", None)),
            "store_id": store.store_id,
            "store_code": store.store_code,
            "store_name": store.display_name or store.store_name,
            "pickup_available": bool(store.pickup_available),
        }
        for store in stores
    ]


def get_owner_store(store_code: str, user: TUsers, db: Session):
    allowed_codes = {
        store["store_code"] for store in get_owner_stores(user, db)
    }
    if store_code not in allowed_codes:
        raise HTTPException(status_code=403, detail="You do not have access to this store.")
    store = (
        db.query(TStores)
        .filter(TStores.store_code == store_code, TStores.is_deleted.is_(False))
        .first()
    )
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found.")
    return store


def _create_order(
    store: TStores,
    request: Union[CustomerStoreOrderRequest, PosStoreOrderRequest],
    db: Session,
    source: str,
    user_id: Optional[int] = None,
    customer: Optional[TStoreCustomers] = None,
    delivery_quote: Optional[dict] = None,
    idempotency_key: Optional[str] = None,
    request_fingerprint: Optional[str] = None,
):
    _check_sale_enabled(store, db)
    fulfillment_type = getattr(request, "fulfillment_type", "PICKUP")
    scheduled_for = getattr(request, "scheduled_for", None)
    delivery_address = (getattr(request, "delivery_address", None) or "").strip() or None
    delivery_latitude = getattr(request, "delivery_latitude", None)
    delivery_longitude = getattr(request, "delivery_longitude", None)
    if source == "CUSTOMER":
        if not store.accept_online_orders:
            raise HTTPException(status_code=409, detail="This store is not accepting online orders.")
        if fulfillment_type == "DELIVERY":
            if not store.delivery_available:
                raise HTTPException(status_code=409, detail="Delivery is not available at this store.")
            if not delivery_address:
                raise HTTPException(status_code=422, detail="Enter a delivery address.")
        elif not store.pickup_available:
            raise HTTPException(status_code=409, detail="Pickup is not available at this store.")
        if scheduled_for and scheduled_for <= datetime.now(timezone.utc):
            raise HTTPException(status_code=422, detail="Choose a future pickup or delivery time.")

    requested_quantities = {}
    for item in request.items:
        requested_quantities[item.product_id] = (
            requested_quantities.get(item.product_id, Decimal("0")) + item.quantity
        )

    inventory_by_product = {}
    products_by_id = {}
    details_by_product = {}
    for product_id, quantity in requested_quantities.items():
        inventory = (
            db.query(TStoreProducts)
            .filter(
                TStoreProducts.store_id == store.store_id,
                TStoreProducts.product_id == product_id,
                TStoreProducts.is_active.is_(True),
                TStoreProducts.is_deleted.is_(False),
            )
            .with_for_update()
            .first()
        )
        product = (
            db.query(TProducts)
            .filter(
                TProducts.product_id == product_id,
                TProducts.status == "active",
                TProducts.is_deleted.is_(False),
            )
            .first()
        )
        details = (
            db.query(TStoreProductDetails)
            .filter(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id == product_id,
                TStoreProductDetails.is_active.is_(True),
                TStoreProductDetails.is_deleted.is_(False),
            )
            .first()
        )
        if inventory is None or product is None or (
            source == "CUSTOMER"
            and not (
                details.available_online
                if details
                else product.available_online
            )
        ):
            raise HTTPException(status_code=409, detail="One or more products are no longer available.")
        product_name = (
            details.product_name
            if details
            else product.product_name if product is not None else "Product"
        )
        if Decimal(str(inventory.available_quantity or 0)) < quantity:
            raise HTTPException(
                status_code=409,
                detail=f"Insufficient stock for {product_name}.",
            )
        if (
            source == "POS"
            and Decimal(str(inventory.stock_quantity or 0)) < quantity
        ):
            raise HTTPException(
                status_code=409,
                detail=f"Insufficient on-hand stock for {product.product_name}.",
            )
        inventory_by_product[product_id] = inventory
        products_by_id[product_id] = product
        details_by_product[product_id] = details

    line_subtotals = {
        product_id: _money(
            Decimal(
                str(
                    (
                        details_by_product[product_id].selling_price
                        if details_by_product[product_id]
                        else products_by_id[product_id].selling_price
                    )
                    or 0
                )
            )
            * quantity
        )
        for product_id, quantity in requested_quantities.items()
    }
    subtotal = _money(sum(line_subtotals.values(), Decimal("0")))
    discount = _money(Decimal(str(getattr(request, "discount_amount", 0) or 0)))
    if discount > subtotal:
        raise HTTPException(status_code=422, detail="Discount cannot exceed the subtotal.")

    if source == "CUSTOMER" and subtotal < Decimal(str(store.minimum_order or 0)):
        raise HTTPException(status_code=422, detail="Order does not meet the store minimum.")

    discount_remaining = discount
    tax_total = Decimal("0")
    order_lines = []
    product_items = list(requested_quantities.items())
    for index, (product_id, quantity) in enumerate(product_items):
        product = products_by_id[product_id]
        details = details_by_product[product_id]
        price = Decimal(
            str((details.selling_price if details else product.selling_price) or 0)
        )
        gst_rate = Decimal(
            str((details.gst_percentage if details else product.gst_percentage) or 0)
        )
        line_subtotal = line_subtotals[product_id]
        line_discount = (
            discount_remaining
            if index == len(product_items) - 1
            else _money(discount * line_subtotal / subtotal)
            if subtotal
            else Decimal("0")
        )
        discount_remaining -= line_discount
        discounted_price = max(line_subtotal - line_discount, Decimal("0"))
        tax_inclusive = details.tax_inclusive if details else product.tax_inclusive
        if tax_inclusive:
            tax = _money(
                discounted_price * gst_rate / (Decimal("100") + gst_rate)
            ) if gst_rate else Decimal("0")
            line_total = discounted_price
        else:
            tax = _money(discounted_price * gst_rate / Decimal("100"))
            line_total = discounted_price + tax
        tax_total += tax
        order_lines.append(
            {
                "product": product,
                "product_name": details.product_name if details else product.product_name,
                "quantity": quantity,
                "unit_price": price,
                "gst_rate": gst_rate,
                "line_total": line_total,
            }
        )

    delivery_fee = Decimal("0")
    if source == "CUSTOMER" and fulfillment_type == "DELIVERY":
        if delivery_quote is not None:
            delivery_fee = Decimal(str(delivery_quote["customer_delivery_fee"]))
        else:
            delivery_fee = Decimal(str(store.delivery_charge or 0))
            free_delivery_above = Decimal(str(store.free_delivery_above or 0))
            if free_delivery_above and subtotal >= free_delivery_above:
                delivery_fee = Decimal("0")
    total = _money(
        sum((line["line_total"] for line in order_lines), Decimal("0")) + delivery_fee
    )
    order = TStoreOrders(
        order_number=f"{store.store_code}-{datetime.now(timezone.utc):%y%m%d%H%M%S}-{uuid4().hex[:6].upper()}",
        store_id=store.store_id,
        customer_id=customer.customer_id if customer else None,
        order_source=source,
        customer_name=(customer.display_name if customer else (request.customer_name or "").strip()) or "Walk-in Customer",
        customer_mobile=getattr(request, "customer_mobile", None),
        customer_email=getattr(request, "customer_email", None),
        status="NEW" if source == "CUSTOMER" else "COMPLETED",
        payment_method=(
            ("PAY_ON_DELIVERY" if fulfillment_type == "DELIVERY" else "PAY_AT_PICKUP")
            if source == "CUSTOMER"
            else getattr(request, "payment_method", "CASH")
        ),
        payment_status="UNPAID" if source == "CUSTOMER" else "PAID",
        paid_date=datetime.now(timezone.utc) if source != "CUSTOMER" else None,
        fulfillment_type=fulfillment_type if source == "CUSTOMER" else "PICKUP",
        scheduled_for=scheduled_for if source == "CUSTOMER" else None,
        delivery_address=delivery_address if source == "CUSTOMER" and fulfillment_type == "DELIVERY" else None,
        delivery_provider="BIKE_PARTNER" if source == "CUSTOMER" and fulfillment_type == "DELIVERY" else None,
        delivery_latitude=delivery_latitude if source == "CUSTOMER" and fulfillment_type == "DELIVERY" else None,
        delivery_longitude=delivery_longitude if source == "CUSTOMER" and fulfillment_type == "DELIVERY" else None,
        request_idempotency_key=idempotency_key,
        request_fingerprint=request_fingerprint,
        delivery_fee=delivery_fee,
        subtotal=subtotal,
        discount_amount=discount,
        tax_amount=_money(tax_total),
        total_amount=total,
        created_by=user_id,
    )
    db.add(order)
    db.flush()

    for line in order_lines:
        product = line["product"]
        inventory = inventory_by_product[product.product_id]
        quantity = line["quantity"]
        inventory.available_quantity = Decimal(str(inventory.available_quantity or 0)) - quantity
        if source == "CUSTOMER":
            inventory.reserved_quantity = Decimal(str(inventory.reserved_quantity or 0)) + quantity
        else:
            inventory.stock_quantity = Decimal(str(inventory.stock_quantity or 0)) - quantity
        db.add(
            TStoreOrderItems(
                order_id=order.order_id,
                product_id=product.product_id,
                product_name=line["product_name"],
                quantity=quantity,
                unit_price=line["unit_price"],
                gst_percentage=line["gst_rate"],
                line_total=line["line_total"],
            )
        )

    db.commit()
    db.refresh(order)
    response = {
        "order_id": order.order_id,
        "order_number": order.order_number,
        "status": order.status,
        "payment_status": order.payment_status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount),
        "tax_amount": float(order.tax_amount),
        "total_amount": float(order.total_amount),
    }
    if source == "CUSTOMER" and fulfillment_type == "DELIVERY":
        from app.services.bizverse_delivery import integration_enabled, sync_delivery_order

        if integration_enabled():
            try:
                delivery = sync_delivery_order(order, store)
                db.commit()
                response["delivery"] = {"enabled": True, **delivery}
                response["delivery_fee"] = float(order.delivery_fee or 0)
                response["total_amount"] = float(order.total_amount)
            except HTTPException as exc:
                logger.warning("Delivery link pending for order %s: %s", order.order_number, exc.detail)
                order.delivery_state = "SYNC_PENDING"
                db.commit()
                response["delivery"] = {"enabled": True, "state": "SYNC_PENDING"}
        else:
            response["delivery"] = {"enabled": False, "state": "NOT_CONFIGURED"}
    return response


def create_customer_order(
    store: TStores,
    request: CustomerStoreOrderRequest,
    db: Session,
    customer: Optional[TStoreCustomers] = None,
    idempotency_key: Optional[str] = None,
):
    if customer and request.customer_mobile.strip() != customer.mobile:
        raise HTTPException(
            status_code=403,
            detail="Use the mobile number linked to your customer account.",
        )
    request_fingerprint = None
    if idempotency_key:
        payload = request.model_dump(mode="json") if hasattr(request, "model_dump") else request.dict()
        payload["customer_id"] = customer.customer_id if customer else None
        request_fingerprint = hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()
        existing = db.query(TStoreOrders).filter(TStoreOrders.request_idempotency_key == idempotency_key).first()
        if existing is not None:
            if existing.request_fingerprint != request_fingerprint:
                raise HTTPException(status_code=409, detail="Idempotency-Key was already used for a different order.")
            return _existing_customer_order_response(existing, store.store_code)

    try:
        quote = None
        if getattr(request, "fulfillment_type", "PICKUP") == "DELIVERY":
            from app.services.bizverse_delivery import integration_enabled, quote_delivery

            if integration_enabled():
                if request.delivery_latitude is None or request.delivery_longitude is None:
                    raise HTTPException(status_code=422, detail="A delivery location pin is required.")
                quote = quote_delivery(store, request.delivery_latitude, request.delivery_longitude)
        return _create_order(
            store, request, db, "CUSTOMER", customer=customer,
            delivery_quote=quote, idempotency_key=idempotency_key,
            request_fingerprint=request_fingerprint,
        )
    except IntegrityError:
        db.rollback()
        if idempotency_key:
            existing = db.query(TStoreOrders).filter(TStoreOrders.request_idempotency_key == idempotency_key).first()
            if existing is not None and existing.request_fingerprint == request_fingerprint:
                return _existing_customer_order_response(existing, store.store_code)
        raise HTTPException(status_code=409, detail="Order conflicts with an existing idempotency key.")
    except Exception:
        db.rollback()
        raise


def _existing_customer_order_response(order: TStoreOrders, store_code: str) -> dict:
    response = {
        "order_id": order.order_id,
        "order_number": order.order_number,
        "status": order.status,
        "payment_status": order.payment_status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount or 0),
        "tax_amount": float(order.tax_amount or 0),
        "delivery_fee": float(order.delivery_fee or 0),
        "total_amount": float(order.total_amount),
    }
    if order.fulfillment_type == "DELIVERY":
        from app.services.bizverse_delivery import integration_enabled, _otp, customer_tracking_token

        response["delivery"] = {
            "enabled": integration_enabled(),
            "state": order.delivery_state or "NOT_CONNECTED",
            "delivery_code": _otp(order.order_number, "delivery") if integration_enabled() else None,
            "delivery_tracking_token": customer_tracking_token(order.order_number, store_code) if integration_enabled() else None,
        }
    return response

def create_pos_order(
    store: TStores,
    request: PosStoreOrderRequest,
    user: TUsers,
    db: Session,
):
    try:
        return _create_order(store, request, db, "POS", user.userid)
    except Exception:
        db.rollback()
        raise


def update_customer_order_status(
    store: TStores,
    order_id: int,
    status: str,
    db: Session,
    payment_method: str = "CASH",
):
    if status != "CANCELLED":
        _check_sale_enabled(store, db)
    order = (
        db.query(TStoreOrders)
        .filter(
            TStoreOrders.order_id == order_id,
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.order_source == "CUSTOMER",
        )
        .with_for_update()
        .first()
    )
    if order is None:
        raise HTTPException(status_code=404, detail="Customer order not found.")
    if order.status != "NEW":
        raise HTTPException(status_code=409, detail="Only new customer orders can be updated.")

    items = db.query(TStoreOrderItems).filter(
        TStoreOrderItems.order_id == order.order_id
    ).all()
    try:
        inventories = {}
        for item in items:
            inventory = (
                db.query(TStoreProducts)
                .filter(
                    TStoreProducts.store_id == store.store_id,
                    TStoreProducts.product_id == item.product_id,
                )
                .with_for_update()
                .first()
            )
            if inventory is None:
                raise HTTPException(
                    status_code=409,
                    detail="Order inventory could not be reconciled.",
                )
            inventories[item.product_id] = inventory

        for item in items:
            inventory = inventories[item.product_id]
            quantity = Decimal(str(item.quantity))
            inventory.reserved_quantity = max(
                Decimal("0"),
                Decimal(str(inventory.reserved_quantity or 0)) - quantity,
            )
            if status == "CANCELLED":
                inventory.available_quantity = (
                    Decimal(str(inventory.available_quantity or 0)) + quantity
                )

        order.status = status
        if status == "COMPLETED":
            order.payment_status = "PAID"
            order.payment_method = payment_method
            order.paid_date = datetime.now(timezone.utc)
            for item in items:
                inventory = inventories[item.product_id]
                inventory.stock_quantity = (
                    Decimal(str(inventory.stock_quantity or 0))
                    - Decimal(str(item.quantity))
                )
        db.commit()
    except Exception:
        db.rollback()
        raise
    if status == "CANCELLED" and order.fulfillment_type == "DELIVERY":
        from app.services.bizverse_delivery import cancel_delivery

        cancel_delivery(order)
        db.commit()
    return {"status": order.status, "payment_status": order.payment_status, "delivery_state": order.delivery_state}


def _pharmacy_metrics(store, db, today, tz):
    from app.databasemodels.pharmacy_workforce import Workday, SalaryExpense
    from app.databasemodels.pharmacy_sales import Ticket
    pending = db.query(Ticket).filter(Ticket.store_id == store.store_id)
    start = datetime.combine(today, datetime.min.time(), tz).astimezone(timezone.utc)
    month = datetime.combine(today.replace(day=1), datetime.min.time(), tz).astimezone(timezone.utc)
    today_sales, month_sales = db.query(
        func.sum(case((TStoreOrders.paid_date >= start, TStoreOrders.total_amount), else_=0)),
        func.sum(TStoreOrders.total_amount),
    ).filter(
        TStoreOrders.store_id == store.store_id, TStoreOrders.payment_status == "PAID",
        TStoreOrders.paid_date >= month, TStoreOrders.paid_date < start + timedelta(days=1),
    ).one()
    totals = stock_by_product(db, store.store_id)
    reorder = []
    count = low = empty = 0
    value = Decimal(0)
    for inv, details in db.query(TStoreProducts, TStoreProductDetails).join(
        TStoreProductDetails, and_(
            TStoreProductDetails.product_id == TStoreProducts.product_id,
            TStoreProductDetails.store_id == TStoreProducts.store_id,
        )
    ).join(TProducts, TProducts.product_id == TStoreProducts.product_id).filter(
        TStoreProducts.store_id == store.store_id, TStoreProducts.is_active.is_(True),
        TStoreProducts.is_deleted.is_(False), TStoreProductDetails.is_active.is_(True),
        TStoreProductDetails.is_deleted.is_(False), TProducts.is_deleted.is_(False),
        TProducts.status == "active",
    ):
        row = totals.get(inv.product_id)
        count += 1
        qty = row["available"] if row else (inv.available_quantity or 0)
        value += row["cost"] if row else (inv.stock_quantity or 0) * (details.purchase_price or 0)
        empty += int(qty <= 0)
        low += int(0 < qty <= (inv.reorder_level or 0))
        if qty <= (inv.reorder_level or 0):
            reorder.append(dict(product_name=details.product_name, available_quantity=float(qty),
                                reorder_level=float(inv.reorder_level or 0)))
    return {
        "reorder": sorted(reorder, key=lambda item: item["available_quantity"])[:10],
        "attendance": db.query(Workday).filter(Workday.store_id==store.store_id,
            Workday.day==today,Workday.status=="PRESENT").count(),
        "salary_expense": float(db.query(func.sum(SalaryExpense.amount)).filter(
            SalaryExpense.store_id==store.store_id, SalaryExpense.period==today.replace(day=1)).scalar() or 0),
        "reviews": pending.filter(Ticket.status == "REVIEW").count(),
        "pending": pending.filter(Ticket.status.in_(["READY", "REVIEW", "APPROVED"]),
                                  Ticket.customer_id.is_not(None)).count(),
        "medicines": len(totals),
        "expired": sum(row["expired"] for row in totals.values()),
        "expiring": sum(row["expiring"] for row in totals.values()),
        "today_sales": float(today_sales or 0), "month_sales": float(month_sales or 0),
        "products": count, "stock_value": float(value or 0),
        "low_stock": low or 0, "out_of_stock": empty or 0,
    }


def get_owner_dashboard(store: TStores, days: int, db: Session):
    initialize_store_catalog(store, db)
    india_timezone = timezone(timedelta(hours=5, minutes=30))
    today_local = datetime.now(india_timezone).date()
    first_day_local = today_local - timedelta(days=days - 1)
    period_start = datetime.combine(first_day_local, datetime.min.time(), india_timezone).astimezone(timezone.utc)
    period_end = datetime.combine(today_local + timedelta(days=1), datetime.min.time(), india_timezone).astimezone(timezone.utc)
    order_query = db.query(TStoreOrders).filter(
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.created_date >= period_start,
        TStoreOrders.created_date < period_end,
    )
    total_orders = order_query.count()
    pending_orders = order_query.filter(TStoreOrders.status == "NEW").count()
    completed_orders = (
        db.query(func.count(TStoreOrders.order_id))
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.payment_status == "PAID",
            TStoreOrders.paid_date >= period_start,
            TStoreOrders.paid_date < period_end,
        )
        .scalar()
    )
    revenue = (
        db.query(func.coalesce(func.sum(TStoreOrders.total_amount), 0))
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.paid_date >= period_start,
            TStoreOrders.paid_date < period_end,
            TStoreOrders.payment_status == "PAID",
        )
        .scalar()
    )
    local_paid_day = (
        func.date(TStoreOrders.paid_date, "+330 minutes")
        if db.get_bind().dialect.name == "sqlite"
        else func.date(func.timezone("Asia/Kolkata", TStoreOrders.paid_date))
    )
    daily_sales = (
        db.query(
            local_paid_day,
            func.coalesce(func.sum(TStoreOrders.total_amount), 0),
        )
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.paid_date >= period_start,
            TStoreOrders.paid_date < period_end,
            TStoreOrders.payment_status == "PAID",
        )
        .group_by(literal_column("1"))
        .order_by(literal_column("1"))
        .all()
    )

    recent_orders = (
        order_query.order_by(TStoreOrders.created_date.desc())
        .limit(8)
        .all()
    )
    recent = []
    for order in recent_orders:
        item_count = (
            db.query(func.coalesce(func.sum(TStoreOrderItems.quantity), 0))
            .filter(TStoreOrderItems.order_id == order.order_id)
            .scalar()
        )
        recent.append(
            {
                "order_id": order.order_id,
                "order_number": order.order_number,
                "customer_name": order.customer_name,
                "item_count": float(item_count or 0),
                "total_amount": float(order.total_amount),
                "payment_method": order.payment_method,
                "status": order.status,
                "fulfillment_type": order.fulfillment_type,
                "delivery_state": order.delivery_state,
                "delivery_request_id": order.delivery_request_id,
                "created_date": order.created_date,
            }
        )

    low_stock_rows = (
        db.query(
            func.coalesce(TStoreProductDetails.product_name, TProducts.product_name),
            TStoreProducts.available_quantity,
            TStoreProducts.reorder_level,
        )
        .select_from(TProducts)
        .join(TStoreProducts, TStoreProducts.product_id == TProducts.product_id)
        .outerjoin(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id == TProducts.product_id,
                TStoreProductDetails.is_active.is_(True),
                TStoreProductDetails.is_deleted.is_(False),
            ),
        )
        .filter(
            TStoreProducts.store_id == store.store_id,
            TStoreProducts.is_active.is_(True),
            TStoreProducts.is_deleted.is_(False),
            TProducts.is_deleted.is_(False),
            TProducts.status == "active",
            TStoreProducts.available_quantity <= TStoreProducts.reorder_level,
        )
        .order_by(TStoreProducts.available_quantity)
        .limit(8)
        .all()
    )

    top_products = (
        db.query(
            TStoreOrderItems.product_name,
            func.sum(TStoreOrderItems.quantity),
            func.sum(TStoreOrderItems.line_total),
        )
        .join(TStoreOrders, TStoreOrders.order_id == TStoreOrderItems.order_id)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.created_date >= period_start,
            TStoreOrders.status == "COMPLETED",
        )
        .group_by(TStoreOrderItems.product_name)
        .order_by(func.sum(TStoreOrderItems.quantity).desc())
        .limit(5)
        .all()
    )

    return {
        "store": {
            "store_name": store.display_name or store.store_name,
            "store_code": store.store_code,
        },
        **({"pharmacy": _pharmacy_metrics(store, db, today_local, india_timezone)}
           if _is_pharmacy(store, db) else {}),
        "period_days": days,
        "sales_total": float(revenue or 0),
        "order_count": total_orders,
        "pending_order_count": pending_orders,
        "average_order_value": float(revenue or 0) / max(completed_orders, 1),
        "daily_sales": [
            {"date": str(sales_day), "amount": float(amount)}
            for sales_day, amount in daily_sales
        ],
        "recent_orders": recent,
        "low_stock": [
            {
                "product_name": name,
                "available_quantity": float(quantity or 0),
                "reorder_level": float(reorder_level or 0),
            }
            for name, quantity, reorder_level in low_stock_rows
        ],
        "top_products": [
            {
                "product_name": name,
                "quantity_sold": float(quantity),
                "sales_total": float(amount),
            }
            for name, quantity, amount in top_products
        ],
    }


def get_owner_inventory(store: TStores, db: Session):
    initialize_store_catalog(store, db)
    rows = (
        db.query(
            TProducts,
            TStoreProducts,
            TStoreProductDetails,
            TStoreCategories,
        )
        .join(TStoreProducts, TStoreProducts.product_id == TProducts.product_id)
        .join(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.store_id == store.store_id,
                TStoreProductDetails.product_id == TProducts.product_id,
            ),
        )
        .outerjoin(
            TStoreCategories,
            and_(
                TStoreCategories.store_category_id
                == TStoreProductDetails.store_category_id,
                TStoreCategories.store_id == store.store_id,
                TStoreCategories.is_active.is_(True),
                TStoreCategories.is_deleted.is_(False),
            ),
        )
        .filter(
            TStoreProducts.store_id == store.store_id,
            TStoreProducts.is_active.is_(True),
            TStoreProducts.is_deleted.is_(False),
            TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False),
            TProducts.status == "active",
            TProducts.is_deleted.is_(False),
        )
        .order_by(TStoreProductDetails.product_name)
        .all()
    )
    totals = stock_by_product(db, store.store_id) if _is_pharmacy(store, db) else {}
    products = []
    for product, inventory, details, category in rows:
        stock = Decimal(str(inventory.stock_quantity or 0))
        available = Decimal(str(inventory.available_quantity or 0))
        reorder_level = Decimal(str(inventory.reorder_level or 0))
        purchase_price = Decimal(str(details.purchase_price or 0))
        managed = totals.get(product.product_id)
        if managed:
            available = managed["available"]
        products.append(
            {
                "product_id": product.product_id,
                "product_name": details.product_name,
                "barcode": details.barcode,
                "category_name": category.category_name if category else "Other",
                "unit": details.unit,
                "purchase_price": float(purchase_price),
                "stock_quantity": float(stock),
                "reserved_quantity": float(inventory.reserved_quantity or 0),
                "available_quantity": float(available),
                "reorder_level": float(reorder_level),
                "medicine_generic": managed["medicine"].generic_name if managed else None,
                "stock_value": float(managed["cost"] if managed else stock * purchase_price),
                "status": "OUT OF STOCK" if available <= 0 else (
                    "LOW STOCK" if available <= reorder_level else "IN STOCK"
                ),
            }
        )
    return {
        "total_products": len(products),
        "low_stock_count": sum(item["status"] == "LOW STOCK" for item in products),
        "out_of_stock_count": sum(item["status"] == "OUT OF STOCK" for item in products),
        "stock_value": sum(item["stock_value"] for item in products),
        "products": products,
    }


def update_owner_inventory(
    store: TStores,
    product_id: int,
    stock_quantity: Decimal,
    reorder_level: Decimal,
    db: Session,
):
    _guard_batch_stock(store, product_id, db)
    inventory = (
        db.query(TStoreProducts)
        .filter(
            TStoreProducts.store_id == store.store_id,
            TStoreProducts.product_id == product_id,
            TStoreProducts.is_active.is_(True),
            TStoreProducts.is_deleted.is_(False),
        )
        .with_for_update()
        .first()
    )
    if inventory is None:
        raise HTTPException(status_code=404, detail="Store inventory item not found.")
    reserved = Decimal(str(inventory.reserved_quantity or 0))
    if stock_quantity < reserved:
        raise HTTPException(
            status_code=409,
            detail="Stock quantity cannot be lower than reserved stock.",
        )
    inventory.stock_quantity = stock_quantity
    inventory.available_quantity = stock_quantity - reserved
    inventory.reorder_level = reorder_level
    db.commit()
    return {"product_id": product_id, "available_quantity": float(inventory.available_quantity)}


def get_owner_orders(store: TStores, status: Optional[str], db: Session):
    query = db.query(TStoreOrders).filter(TStoreOrders.store_id == store.store_id)
    if status:
        query = query.filter(TStoreOrders.status == status.upper())
    orders = query.order_by(TStoreOrders.created_date.desc()).limit(100).all()
    order_ids = [order.order_id for order in orders]
    item_counts = {}
    if order_ids:
        rows = (
            db.query(
                TStoreOrderItems.order_id,
                func.sum(TStoreOrderItems.quantity),
            )
            .filter(TStoreOrderItems.order_id.in_(order_ids))
            .group_by(TStoreOrderItems.order_id)
            .all()
        )
        item_counts = {order_id: float(count or 0) for order_id, count in rows}
    return [
        {
            "order_id": order.order_id,
            "order_number": order.order_number,
            "order_source": order.order_source,
            "customer_name": order.customer_name,
            "customer_mobile": order.customer_mobile,
            "status": order.status,
            "payment_method": order.payment_method,
            "payment_status": order.payment_status,
            "fulfillment_type": order.fulfillment_type,
            "scheduled_for": order.scheduled_for,
            "delivery_address": order.delivery_address,
            "delivery_provider": order.delivery_provider,
            "delivery_state": order.delivery_state,
            "delivery_request_id": order.delivery_request_id,
            "delivery_fee": float(order.delivery_fee or 0),
            "item_count": item_counts.get(order.order_id, 0),
            "total_amount": float(order.total_amount),
            "created_date": order.created_date,
        }
        for order in orders
    ]


def get_owner_customers(store: TStores, db: Session):
    rows = (
        db.query(
            func.max(TStoreOrders.customer_name),
            TStoreOrders.customer_mobile,
            func.max(TStoreOrders.customer_email),
            func.count(TStoreOrders.order_id),
            func.sum(
                case(
                    (
                        and_(
                            TStoreOrders.status == "COMPLETED",
                            TStoreOrders.payment_status == "PAID",
                        ),
                        TStoreOrders.total_amount,
                    ),
                    else_=0,
                )
            ),
            func.max(TStoreOrders.created_date),
        )
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.customer_mobile.isnot(None),
            TStoreOrders.customer_mobile != "",
        )
        .group_by(TStoreOrders.customer_mobile)
        .order_by(func.max(TStoreOrders.created_date).desc())
        .all()
    )
    return [
        {
            "customer_name": name,
            "customer_mobile": mobile,
            "customer_email": email,
            "order_count": int(order_count),
            "sales_total": float(sales_total or 0),
            "last_order_date": last_order,
        }
        for name, mobile, email, order_count, sales_total, last_order in rows
    ]


def get_owner_customer_orders(store: TStores, customer_mobile: str, db: Session):
    orders = (
        db.query(TStoreOrders)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.customer_mobile == customer_mobile.strip(),
        )
        .order_by(TStoreOrders.created_date.desc())
        .limit(100)
        .all()
    )
    result = []
    for order in orders:
        items = (
            db.query(TStoreOrderItems)
            .filter(TStoreOrderItems.order_id == order.order_id)
            .order_by(TStoreOrderItems.order_item_id)
            .all()
        )
        result.append(
            {
                "order_id": order.order_id,
                "order_number": order.order_number,
                "customer_name": order.customer_name,
                "status": order.status,
                "fulfillment_type": order.fulfillment_type,
                "scheduled_for": order.scheduled_for,
                "delivery_address": order.delivery_address,
                "delivery_provider": order.delivery_provider,
                "delivery_fee": float(order.delivery_fee or 0),
                "payment_method": order.payment_method,
                "payment_status": order.payment_status,
                "subtotal": float(order.subtotal),
                "discount_amount": float(order.discount_amount or 0),
                "tax_amount": float(order.tax_amount or 0),
                "total_amount": float(order.total_amount),
                "created_date": order.created_date,
                "items": [
                    {
                        "product_name": item.product_name,
                        "quantity": float(item.quantity),
                        "unit_price": float(item.unit_price),
                        "gst_percentage": float(item.gst_percentage or 0),
                        "line_total": float(item.line_total),
                    }
                    for item in items
                ],
            }
        )
    return result


def get_owner_order_details(store: TStores, order_id: int, db: Session):
    order = (
        db.query(TStoreOrders)
        .filter(
            TStoreOrders.store_id == store.store_id,
            TStoreOrders.order_id == order_id,
        )
        .first()
    )
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    items = (
        db.query(TStoreOrderItems)
        .filter(TStoreOrderItems.order_id == order.order_id)
        .order_by(TStoreOrderItems.order_item_id)
        .all()
    )
    return {
        "order_id": order.order_id,
        "order_number": order.order_number,
        "customer_name": order.customer_name,
        "status": order.status,
        "fulfillment_type": order.fulfillment_type,
        "scheduled_for": order.scheduled_for,
        "delivery_address": order.delivery_address,
        "delivery_provider": order.delivery_provider,
        "delivery_state": order.delivery_state,
        "delivery_request_id": order.delivery_request_id,
        "delivery_fee": float(order.delivery_fee or 0),
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount or 0),
        "tax_amount": float(order.tax_amount or 0),
        "total_amount": float(order.total_amount),
        "created_date": order.created_date,
        "items": [
            {
                "product_id": item.product_id,
                "product_name": item.product_name,
                "quantity": float(item.quantity),
                "unit_price": float(item.unit_price),
                "gst_percentage": float(item.gst_percentage or 0),
                "line_total": float(item.line_total),
            }
            for item in items
        ],
    }


def get_owner_reports(store: TStores, days: int, db: Session):
    initialize_store_catalog(store, db)
    period_start = datetime.now(timezone.utc) - timedelta(days=days)
    completed_orders = TStoreOrders.status == "COMPLETED"
    paid_orders = TStoreOrders.payment_status == "PAID"
    order_filter = (
        TStoreOrders.store_id == store.store_id,
        TStoreOrders.created_date >= period_start,
        completed_orders,
        paid_orders,
    )
    sales, order_count, tax_total = (
        db.query(
            func.coalesce(func.sum(TStoreOrders.total_amount), 0),
            func.count(TStoreOrders.order_id),
            func.coalesce(func.sum(TStoreOrders.tax_amount), 0),
        )
        .filter(*order_filter)
        .one()
    )
    items_sold = (
        db.query(func.coalesce(func.sum(TStoreOrderItems.quantity), 0))
        .join(TStoreOrders, TStoreOrders.order_id == TStoreOrderItems.order_id)
        .filter(*order_filter)
        .scalar()
    )
    daily_sales = (
        db.query(
            func.date(TStoreOrders.created_date),
            func.coalesce(func.sum(TStoreOrders.total_amount), 0),
        )
        .filter(*order_filter)
        .group_by(func.date(TStoreOrders.created_date))
        .order_by(func.date(TStoreOrders.created_date))
        .all()
    )
    category_sales = (
        db.query(
            TStoreCategories.category_name,
            func.coalesce(func.sum(TStoreOrderItems.line_total), 0),
        )
        .select_from(TStoreOrderItems)
        .join(
            TStoreProductDetails,
            and_(
                TStoreProductDetails.product_id == TStoreOrderItems.product_id,
                TStoreProductDetails.store_id == store.store_id,
            ),
        )
        .join(
            TStoreCategories,
            TStoreCategories.store_category_id
            == TStoreProductDetails.store_category_id,
        )
        .join(TStoreOrders, TStoreOrders.order_id == TStoreOrderItems.order_id)
        .filter(*order_filter)
        .group_by(TStoreCategories.category_name)
        .order_by(func.sum(TStoreOrderItems.line_total).desc())
        .all()
    )
    product_sales = (
        db.query(
            TStoreOrderItems.product_name,
            func.sum(TStoreOrderItems.quantity),
            func.sum(TStoreOrderItems.line_total),
        )
        .join(TStoreOrders, TStoreOrders.order_id == TStoreOrderItems.order_id)
        .filter(*order_filter)
        .group_by(TStoreOrderItems.product_name)
        .order_by(func.sum(TStoreOrderItems.line_total).desc())
        .all()
    )
    payment_sales = (
        db.query(
            TStoreOrders.payment_method,
            func.count(TStoreOrders.order_id),
            func.sum(TStoreOrders.total_amount),
        )
        .filter(*order_filter)
        .group_by(TStoreOrders.payment_method)
        .order_by(func.sum(TStoreOrders.total_amount).desc())
        .all()
    )
    inventory = get_owner_inventory(store, db)
    return {
        "period_days": days,
        "sales_total": float(sales or 0),
        "order_count": int(order_count),
        "items_sold": float(items_sold or 0),
        "average_order_value": float(sales or 0) / order_count if order_count else 0,
        "tax_total": float(tax_total or 0),
        "daily_sales": [
            {"date": str(day), "amount": float(amount)} for day, amount in daily_sales
        ],
        "category_sales": [
            {"category_name": name, "sales_total": float(amount)}
            for name, amount in category_sales
        ],
        "product_sales": [
            {
                "product_name": name,
                "quantity_sold": float(quantity),
                "sales_total": float(amount),
            }
            for name, quantity, amount in product_sales
        ],
        "payment_sales": [
            {
                "payment_method": method,
                "order_count": int(count),
                "sales_total": float(amount),
            }
            for method, count, amount in payment_sales
        ],
        "stock_report": inventory["products"],
    }


def get_owner_settings(store: TStores):
    return {
        "store_code": store.store_code,
        "store_name": store.store_name,
        "display_name": store.display_name,
        "description": store.description,
        "address_line1": store.address_line1,
        "area": store.area,
        "city": store.city,
        "state": store.state,
        "pincode": store.pincode,
        "contact_number": store.contact_number or store.owner_mobile,
        "operating_hours": store.operating_hours,
        "gst_enabled": bool(store.gst_enabled),
        "pickup_available": bool(store.pickup_available),
        "accept_online_orders": bool(store.accept_online_orders),
        "visible_to_customers": bool(store.visible_to_customers),
        "minimum_order": float(store.minimum_order or 0),
    }


def update_owner_settings(store: TStores, changes: dict, db: Session):
    allowed_fields = {
        "display_name",
        "description",
        "address_line1",
        "area",
        "city",
        "state",
        "pincode",
        "contact_number",
        "operating_hours",
        "gst_enabled",
        "pickup_available",
        "accept_online_orders",
        "visible_to_customers",
        "minimum_order",
    }
    for field, value in changes.items():
        if field in allowed_fields:
            setattr(store, field, value)
    db.commit()
    db.refresh(store)
    return get_owner_settings(store)
