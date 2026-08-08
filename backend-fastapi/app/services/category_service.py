from sqlalchemy.orm import Session
import uuid

from app.db_models import TCategory, TTag , TCategoryTypes , TUnit,TGstrates
from app.models.category.category_models import (
    CategoryCreateRequest,
    CategoryUpdateRequest
)


###########################################################
# GET ALL CATEGORIES
###########################################################
def get_categories_service(db: Session):
    print("/categories GET called")
    try:
        categories = (
            db.query(TCategory)
            .filter(TCategory.is_deleted == False)
            .order_by(TCategory.category_id.desc())
            .all()
        )
        return {
            "status": True,
            "message": "Categories fetched successfully",
            "data": categories
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# GET SINGLE CATEGORY
###########################################################
def get_category_service(category_id: int, db: Session):
    print(f"/categories/{category_id} GET called")
    try:
        category = (
            db.query(TCategory)
            .filter(TCategory.category_id == category_id)
            .first()
        )
        if not category:
            return {
                "status": False,
                "message": "Category not found"
            }
        return {
            "status": True,
            "message": "Category fetched successfully",
            "data": category
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# CREATE CATEGORY
###########################################################
def create_category_service(request: CategoryCreateRequest, db: Session):
    print("/categories POST called", request)
    try:
        # Check if category name already exists
        existing = (
            db.query(TCategory)
            .filter(TCategory.category_name == request.category_name)
            .first()
        )
        if existing:
            return {
                "status": False,
                "message": "Category name already exists"
            }

        # Generate category code
        code = f"CAT-{uuid.uuid4().hex[:6].upper()}-{uuid.uuid4().hex[:3].upper()}"

        # Create new category
        new_category = TCategory(
            category_name=request.category_name,
            category_type=request.category_type,
            category_code=code,
            display_order=request.display_order,
            is_active=request.is_active,
            description=request.description,
            image_url=request.image_url,
            default_unit=request.default_unit,
            low_stock_alert=request.low_stock_alert,
            reorder_level=request.reorder_level,
            is_barcode_required=request.is_barcode_required,
            is_batch_required=request.is_batch_required,
            is_expiry_required=request.is_expiry_required,
            is_manufacturing_required=request.is_manufacturing_required,
            is_stock_tracking_enabled=request.is_stock_tracking_enabled,
            is_gst_applicable=request.is_gst_applicable,
            gst_percentage=request.gst_percentage,
            hsn_code=request.hsn_code,
            is_marketplace_visible=request.is_marketplace_visible,
            is_featured=request.is_featured,
            is_discount_allowed=request.is_discount_allowed,
            is_return_allowed=request.is_return_allowed,
            sort_priority=request.sort_priority,
            remarks=request.remarks,
            parent_category_id=request.parent_category_id if request.parent_category_id != 0 else None,
            created_by=1  # Default user ID, change later if needed
        )
        db.add(new_category)
        db.commit()
        db.refresh(new_category)

        # Add tags
        if request.tags:
            for tag_name in request.tags:
                tag = db.query(TTag).filter(TTag.tag_name == tag_name).first()
                if not tag:
                    tag = TTag(tag_name=tag_name)
                    db.add(tag)
                    db.flush()
                if tag not in new_category.tags:
                    new_category.tags.append(tag)
            db.commit()

        return {
            "status": True,
            "message": "Category created successfully",
            "data": new_category
        }
    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# UPDATE CATEGORY
###########################################################
def update_category_service(
    category_id: int,
    request: CategoryUpdateRequest,
    db: Session
):
    print(f"/categories/{category_id} PUT called", request)
    try:
        existing = (
            db.query(TCategory)
            .filter(TCategory.category_id == category_id)
            .first()
        )
        if not existing:
            return {
                "status": False,
                "message": "Category not found"
            }

        # Update fields (exclude tags)
        update_data = request.model_dump(exclude={'tags'}, exclude_unset=True)
        for field, value in update_data.items():
            if value is not None:
                setattr(existing, field, value)

        # Update tags if provided
        if request.tags is not None:
            existing.tags.clear()
            for tag_name in request.tags:
                tag = db.query(TTag).filter(TTag.tag_name == tag_name).first()
                if not tag:
                    tag = TTag(tag_name=tag_name)
                    db.add(tag)
                    db.flush()
                existing.tags.append(tag)

        db.commit()
        db.refresh(existing)

        return {
            "status": True,
            "message": "Category updated successfully",
            "data": existing
        }
    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# SOFT DELETE CATEGORY (set is_active = False)
###########################################################
def delete_category_service(category_id: int, db: Session):
    print(f"/categories/{category_id} SOFT DELETE called")
    try:
        category = db.query(TCategory).filter(TCategory.category_id == category_id).first()
        if not category:
            return {
                "status": False,
                "message": "Category not found"
            }

        # Optional: Prevent soft-deleting if it has active subcategories
        subcategories = db.query(TCategory).filter(
            TCategory.parent_category_id == category_id,
            TCategory.is_active == True
        ).count()
        if subcategories > 0:
            return {
                "status": False,
                "message": "Cannot deactivate category with active subcategories"
            }

        # Soft delete: just set inactive
        category.is_deleted = True
        db.commit()

        return {
            "status": True,
            "message": "Category deactivated successfully"
        }
    except Exception as e:
        db.rollback()
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# GET TAG SUGGESTIONS
###########################################################
def get_tag_suggestions_service(q: str = None, db: Session = None):
    print(f"/tags/suggestions called with q={q}")
    try:
        query = db.query(TTag).filter(TTag.is_active == True)
        if q:
            query = query.filter(TTag.tag_name.ilike(f"{q}%"))
        tags = query.limit(10).all()
        return {
            "status": True,
            "message": "Tags fetched successfully",
            "data": tags
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# GET CATEGORY TYPES
###########################################################
def get_category_types_service(db: Session):
    print("/category-types called")
    try:
        types = (
            db.query(TCategoryTypes)
            .filter(TCategoryTypes.is_deleted == False)
            .order_by(TCategoryTypes.category_type_id.asc())
            .all()
        )

        return {
            "status" : True,
            "data" : [
                {
                    "category_type_id" : type.category_type_id,
                    "type_name" : type.type_name
                }
                for type in types
            ]
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }


###########################################################
# GET UNITS
###########################################################
def get_units_service(db: Session):
    print("/units called")
    try:
        units = (
            db.query(TUnit)
            .filter(TUnit.is_active == True)
            .order_by(TUnit.unit_id.asc())
            .all()
        )
        return {
            "status": True,
            "message": "Units fetched successfully",
            "data": [
                {
                    "unit_id" : unit.unit_id,
                    "unit_name" : unit.unit_name
                }
                for unit in units
            ]
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }

def get_gst_rates(db: Session):
    print("/gst rates is calling")

    try:
        gst = (
            db.query(TGstrates)
            .filter(TGstrates.is_deleted == False)
            .order_by(TGstrates.gst_rate_id)
            .all()
        )
        return {
            "status" : True,
            "data" : [
                {
                    "gst_rate_id" : g.gst_rate_id,
                    "gst_label" : g.gst_label
                }

                for g in gst
            ]
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e),
            "data" : []
        }

def get_all_tags(db: Session):
    try:
        tags = (
            db.query(TTag)
            .filter(TTag.is_active == True)
            .order_by(TTag.tag_id)
            .all()
        )

        return {
            "status" : True,
            "data" : [
                {
                    "tag_id" : t.tag_id,
                    "tag_name" : t.tag_name
                }
                for t in tags
            ] 
        }
    except Exception as e:
        return {
            "status" : False,
            "message" : str(e)
        }

# ============================================================
# GET CATEGORY IDs AND CODES (lightweight service)
# ============================================================
def get_category_ids_and_codes_service(limit: int, db: Session):
    print(f"/categories/ids service called with limit={limit}")
    try:
        categories = (
            db.query(TCategory.category_id, TCategory.category_code)
            .filter(TCategory.is_active == True)
            .order_by(TCategory.category_id.desc())
            .limit(limit)
            .all()
        )
        return {
            "status": True,
            "message": "Category IDs and codes fetched successfully",
            "data": [{"category_id": c[0], "category_code": c[1]} for c in categories]
        }
    except Exception as e:
        return {
            "status": False,
            "message": str(e)
        }

