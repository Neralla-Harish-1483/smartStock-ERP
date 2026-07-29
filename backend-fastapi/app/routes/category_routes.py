from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.env import get_db
from app.models.category.category_models import (
    CategoryCreateRequest,
    CategoryUpdateRequest
)
from app.services.category_service import (
    get_categories_service,
    get_category_service,
    create_category_service,
    update_category_service,
    delete_category_service,
    get_tag_suggestions_service,
    get_category_types_service,
    get_units_service
)

router = APIRouter()


###########################################################
# CATEGORY ENDPOINTS
###########################################################
@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    print("get_categories is calling from the routes")
    return get_categories_service(db)


@router.get("/categories/{category_id}")
def get_category(category_id: int, db: Session = Depends(get_db)):
    print("get_category is calling from the routes")
    return get_category_service(category_id, db)


@router.post("/categories")
def create_category(
    request: CategoryCreateRequest,
    db: Session = Depends(get_db)
):
    print("create_category is calling from the routes")
    return create_category_service(request, db)


@router.put("/categories/{category_id}")
def update_category(
    category_id: int,
    request: CategoryUpdateRequest,
    db: Session = Depends(get_db)
):
    print("update_category is calling from the routes")
    return update_category_service(category_id, request, db)


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    print("delete_category is calling from the routes")
    return delete_category_service(category_id, db)


###########################################################
# TAG ENDPOINTS
###########################################################
@router.get("/tags/suggestions")
def get_tag_suggestions(
    q: Optional[str] = Query(None, description="Search term"),
    db: Session = Depends(get_db)
):
    print("get_tag_suggestions is calling from the routes")
    return get_tag_suggestions_service(q, db)


###########################################################
# DROPDOWN OPTIONS ENDPOINTS
###########################################################
@router.get("/category-types")
def get_category_types():
    print("get_category_types is calling from the routes")
    return get_category_types_service()


@router.get("/units")
def get_units():
    print("get_units is calling from the routes")
    return get_units_service()

# ============================================================
# GET CATEGORY IDs AND CODES (lightweight)
# ============================================================
@router.get("/categories/ids")
def get_category_ids_and_codes(
    limit: Optional[int] = Query(10, description="Number of latest categories to return"),
    db: Session = Depends(get_db)
):
    print(f"/categories/ids called with limit={limit}")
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