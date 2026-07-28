from pydantic import BaseModel
from typing import Optional, List

# ============ REQUEST MODELS ============

class CategoryCreateRequest(BaseModel):
    category_name: str
    category_type: str = "General"
    display_order: Optional[int] = 0
    is_active: Optional[bool] = True
    description: Optional[str] = None
    image_url: Optional[str] = None
    default_unit: Optional[str] = "Pieces"
    low_stock_alert: Optional[int] = 0
    reorder_level: Optional[int] = 0
    is_barcode_required: Optional[bool] = False
    is_batch_required: Optional[bool] = False
    is_expiry_required: Optional[bool] = False
    is_manufacturing_required: Optional[bool] = False
    is_stock_tracking_enabled: Optional[bool] = True
    is_gst_applicable: Optional[bool] = False
    gst_percentage: Optional[float] = 0.0
    hsn_code: Optional[str] = None
    is_marketplace_visible: Optional[bool] = True
    is_featured: Optional[bool] = False
    is_discount_allowed: Optional[bool] = True
    is_return_allowed: Optional[bool] = True
    sort_priority: Optional[int] = 0
    remarks: Optional[str] = None
    parent_category_id: Optional[int] = None
    tags: Optional[List[str]] = []  # List of tag names

class CategoryUpdateRequest(BaseModel):
    category_name: Optional[str] = None
    category_type: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    default_unit: Optional[str] = None
    low_stock_alert: Optional[int] = None
    reorder_level: Optional[int] = None
    is_barcode_required: Optional[bool] = None
    is_batch_required: Optional[bool] = None
    is_expiry_required: Optional[bool] = None
    is_manufacturing_required: Optional[bool] = None
    is_stock_tracking_enabled: Optional[bool] = None
    is_gst_applicable: Optional[bool] = None
    gst_percentage: Optional[float] = None
    hsn_code: Optional[str] = None
    is_marketplace_visible: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_discount_allowed: Optional[bool] = None
    is_return_allowed: Optional[bool] = None
    sort_priority: Optional[int] = None
    remarks: Optional[str] = None
    parent_category_id: Optional[int] = None
    tags: Optional[List[str]] = []

class CategoryIdRequest(BaseModel):
    category_id: int

class TagSuggestionRequest(BaseModel):
    q: Optional[str] = None