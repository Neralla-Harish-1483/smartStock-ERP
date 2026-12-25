import json
from sqlalchemy.orm import Session
from app.models.products.products import (CreateProductResponse,UpdateProductResponse,DeleteProductResponse)
from app.db_models import TProducts,TCategory
from datetime import datetime


def _product_images(value):
    if not value:
        return []
    if isinstance(value, list):
        return value
    try:
        decoded = json.loads(value)
        return decoded if isinstance(decoded, list) else [decoded]
    except (TypeError, ValueError):
        return [value]


def _product_tags(value):
    if not value:
        return []
    if isinstance(value, list):
        return value
    try:
        decoded = json.loads(value)
        return decoded if isinstance(decoded, list) else [decoded]
    except (TypeError, ValueError):
        return [tag.strip() for tag in value.split(",") if tag.strip()]


def _product_response(product):
    data = {column.name: getattr(product, column.name) for column in product.__table__.columns}
    data["product_images"] = _product_images(product.product_images)
    data["tags"] = _product_tags(product.tags)
    return data


def get_all_products(db: Session):
    print("Get all products is calling")

    try:
        products = (
            db.query(TProducts)
            .filter(
                TProducts.is_deleted == False,
                TProducts.is_store_local.is_(False),
            )
            .order_by(TProducts.product_id)
            .all()
        )
        return {
            "status" : True,
            "data" : [_product_response(product) for product in products]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def generate_unique_product_code(db:Session):
    product_code = (
        db.query(TProducts.product_id)
        .order_by(TProducts.product_id.desc())
        .first()
    )
    if product_code:
        next_id = product_code[0]+1
    else:
        next_id = 1
    return {
        "status" : True,
        "uniquecode" : f"PRD-0{next_id:03d}"
    }

def get_all_categories(db:Session):

    try:
        categories = (
            db.query(TCategory)
            .filter(TCategory.parent_category_id.is_(None),TCategory.is_deleted == False)
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "category_id" : c.category_id,
                    "category_name" : c.category_name
                }
                for c in categories
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }
        
def get_all_sub_category(category_id: int , db: Session):
    try:
        sub_category = (
            db.query(TCategory)
            .filter(TCategory.parent_category_id == category_id)
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "category_id" : c.category_id,
                    "category_name" : c.category_name
                }
                for c in sub_category
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

def create_product(request: CreateProductResponse, db: Session):
    print("Create Product is calling")

    try:
        # ---------------------------------------------------------
        # 1. Check duplicate product name
        # ---------------------------------------------------------
        existing_product = (
            db.query(TProducts)
            .filter(
                TProducts.product_name == request.product_name,
                TProducts.is_deleted == False
            )
            .first()
        )

        if existing_product:
            return {
                "status": False,
                "message": "Product already exists."
            }

        # ---------------------------------------------------------
        # 2. Check duplicate product code
        # ---------------------------------------------------------
        existing_code = (
            db.query(TProducts)
            .filter(
                TProducts.product_code == request.product_code,
                TProducts.is_deleted == False
            )
            .first()
        )

        if existing_code:
            return {
                "status": False,
                "message": "Product code already exists."
            }

        # ---------------------------------------------------------
        # 3. Check duplicate SKU
        # ---------------------------------------------------------
        existing_sku = (
            db.query(TProducts)
            .filter(
                TProducts.sku == request.sku,
                TProducts.is_deleted == False
            )
            .first()
        )

        if existing_sku:
            return {
                "status": False,
                "message": "SKU already exists."
            }

        # ---------------------------------------------------------
        # 4. Validate Category
        # ---------------------------------------------------------
        if request.category_id:

            category = (
                db.query(TCategory)
                .filter(
                    TCategory.category_id == request.category_id,
                    TCategory.is_deleted == False
                )
                .first()
            )

            if not category:
                return {
                    "status": False,
                    "message": "Category not found."
                }

        # ---------------------------------------------------------
        # 5. Create Product
        # ---------------------------------------------------------
        product = TProducts(

            product_name=request.product_name,
            product_code=request.product_code,
            sku=request.sku,
            barcode=request.barcode,

            category_id=request.category_id,
            sub_category_id=request.sub_category_id,

            brand=request.brand,
            description=request.description,

            unit=request.unit,
            weight=request.weight,
            weight_unit=request.weight_unit,

            length=request.length,
            width=request.width,
            height=request.height,

            color=request.color,
            size=request.size,

            manufacturer=request.manufacturer,
            country_of_origin=request.country_of_origin,

            opening_stock=request.opening_stock,
            minimum_stock=request.minimum_stock,
            maximum_stock=request.maximum_stock,

            reorder_level=request.reorder_level,
            reorder_quantity=request.reorder_quantity,

            purchase_price=request.purchase_price,
            selling_price=request.selling_price,
            mrp=request.mrp,

            discount_percentage=request.discount_percentage,
            discount_amount=request.discount_amount,

            currency=request.currency,

            gst_applicable=request.gst_applicable,
            gst_percentage=request.gst_percentage,
            hsn_code=request.hsn_code,
            tax_inclusive=request.tax_inclusive,

            supplier_id=request.supplier_id,
            supplier_product_code=request.supplier_product_code,
            lead_time=request.lead_time,

            available_online=request.available_online,
            featured_product=request.featured_product,
            return_allowed=request.return_allowed,

            cash_on_delivery=request.cash_on_delivery,
            home_delivery_available=request.home_delivery_available,

            search_keywords=request.search_keywords,
            display_order=request.display_order,

            status=request.status,

            barcode_required=request.barcode_required,
            batch_required=request.batch_required,
            expiry_required=request.expiry_required,
            manufacturing_date_required=request.manufacturing_date_required,
            serial_number_required=request.serial_number_required,

            remarks=request.remarks,

            tags=json.dumps(request.tags or []),
            product_images=json.dumps(request.product_images or []),

            created_by=request.created_by,
            created_date=datetime.now(),

            modified_by=request.modified_by,
            modified_date=datetime.now(),

            is_deleted=False
        )

        db.add(product)
        db.commit()
        db.refresh(product)

        return {
            "status": True,
            "message": "Product created successfully.",
            "data": _product_response(product)
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }


def update_product(
    request: UpdateProductResponse,
    db: Session
):
    print("Update Product is calling")

    try:

        # ---------------------------------------------------------
        # 1. Get Product
        # ---------------------------------------------------------
        product = (
            db.query(TProducts)
            .filter(
                TProducts.product_id == request.product_id,
                TProducts.is_deleted == False,
                TProducts.is_store_local.is_(False),
            )
            .first()
        )

        if not product:
            return {
                "status": False,
                "message": "Product not found."
            }

        # ---------------------------------------------------------
        # 2. Check duplicate product name
        # ---------------------------------------------------------
        duplicate_name = (
            db.query(TProducts)
            .filter(
                TProducts.product_name == request.product_name,
                TProducts.product_id != request.product_id,
                TProducts.is_deleted == False
            )
            .first()
        )

        if duplicate_name:
            return {
                "status": False,
                "message": "Another product with this name already exists."
            }

        # ---------------------------------------------------------
        # 3. Check duplicate product code
        # ---------------------------------------------------------
        duplicate_code = (
            db.query(TProducts)
            .filter(
                TProducts.product_code == request.product_code,
                TProducts.product_id != request.product_id,
                TProducts.is_deleted == False
            )
            .first()
        )

        if duplicate_code:
            return {
                "status": False,
                "message": "Product code already exists."
            }

        # ---------------------------------------------------------
        # 4. Check duplicate SKU
        # ---------------------------------------------------------
        duplicate_sku = (
            db.query(TProducts)
            .filter(
                TProducts.sku == request.sku,
                TProducts.product_id != request.product_id,
                TProducts.is_deleted == False
            )
            .first()
        )

        if duplicate_sku:
            return {
                "status": False,
                "message": "SKU already exists."
            }

        # ---------------------------------------------------------
        # 5. Validate Category
        # ---------------------------------------------------------
        if request.category_id:

            category = (
                db.query(TCategory)
                .filter(
                    TCategory.category_id == request.category_id,
                    TCategory.is_deleted == False
                )
                .first()
            )

            if not category:
                return {
                    "status": False,
                    "message": "Category not found."
                }

        # ---------------------------------------------------------
        # 6. Update Product
        # ---------------------------------------------------------

        product.product_name = request.product_name
        product.product_code = request.product_code
        product.sku = request.sku
        product.barcode = request.barcode

        product.category_id = request.category_id
        product.sub_category_id = request.sub_category_id

        product.brand = request.brand
        product.description = request.description

        product.unit = request.unit
        product.weight = request.weight
        product.weight_unit = request.weight_unit

        product.length = request.length
        product.width = request.width
        product.height = request.height

        product.color = request.color
        product.size = request.size

        product.manufacturer = request.manufacturer
        product.country_of_origin = request.country_of_origin

        product.opening_stock = request.opening_stock
        product.minimum_stock = request.minimum_stock
        product.maximum_stock = request.maximum_stock

        product.reorder_level = request.reorder_level
        product.reorder_quantity = request.reorder_quantity

        product.purchase_price = request.purchase_price
        product.selling_price = request.selling_price
        product.mrp = request.mrp

        product.discount_percentage = request.discount_percentage
        product.discount_amount = request.discount_amount

        product.currency = request.currency

        product.gst_applicable = request.gst_applicable
        product.gst_percentage = request.gst_percentage
        product.hsn_code = request.hsn_code
        product.tax_inclusive = request.tax_inclusive

        product.supplier_id = request.supplier_id
        product.supplier_product_code = request.supplier_product_code
        product.lead_time = request.lead_time

        product.available_online = request.available_online
        product.featured_product = request.featured_product
        product.return_allowed = request.return_allowed

        product.cash_on_delivery = request.cash_on_delivery
        product.home_delivery_available = request.home_delivery_available

        product.search_keywords = request.search_keywords
        product.display_order = request.display_order

        product.status = request.status

        product.barcode_required = request.barcode_required
        product.batch_required = request.batch_required
        product.expiry_required = request.expiry_required
        product.manufacturing_date_required = request.manufacturing_date_required
        product.serial_number_required = request.serial_number_required

        product.remarks = request.remarks

        product.tags = json.dumps(request.tags or [])
        product.product_images = json.dumps(request.product_images or [])

        product.modified_by = request.modified_by
        product.modified_date = datetime.now()

        # ---------------------------------------------------------
        # 7. Commit
        # ---------------------------------------------------------

        db.commit()
        db.refresh(product)

        return {
            "status": True,
            "message": "Product updated successfully.",
            "data": _product_response(product)
        }

    except Exception as e:

        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
        
def delete_product(request: DeleteProductResponse, db: Session):
    print("Delete product is calling")

    try:
        product = (
            db.query(TProducts)
            .filter(
                TProducts.product_id == request.product_id,
                TProducts.is_store_local.is_(False),
            )
            .first()
        )

        # Product not found
        if not product:
            return {
                "status": False,
                "message": "Product Not Found!"
            }

        # Already deleted
        if product.is_deleted:
            return {
                "status": False,
                "message": "Product Already Deleted"
            }

        # Soft delete
        product.is_deleted = True
        db.commit()

        return {
            "status": True,
            "message": "Product Deleted Successfully"
        }

    except Exception as e:
        db.rollback()

        return {
            "status": False,
            "message": str(e)
        }
