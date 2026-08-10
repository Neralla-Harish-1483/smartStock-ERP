from pydantic import BaseModel
from typing import Optional,List,Any
from datetime import datetime

class CreateProductResponse(BaseModel):

    product_name: str
    product_code: str
    sku: str
    barcode: Optional[str] = None

    category_id: Optional[int] = None
    sub_category_id: Optional[int] = None

    brand: Optional[str] = None
    description: Optional[str] = None

    unit: Optional[str] = None
    weight: Optional[float] = None
    weight_unit: Optional[str] = None

    length: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None

    color: Optional[str] = None
    size: Optional[str] = None

    manufacturer: Optional[str] = None
    country_of_origin: Optional[str] = None

    opening_stock: Optional[float] = 0
    minimum_stock: Optional[float] = 0
    maximum_stock: Optional[float] = None

    reorder_level: Optional[float] = 0
    reorder_quantity: Optional[float] = None

    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    mrp: Optional[float] = None

    discount_percentage: Optional[float] = None
    discount_amount: Optional[float] = None

    currency: Optional[str] = "INR"

    gst_applicable: bool = True
    gst_percentage: Optional[float] = None
    hsn_code: Optional[str] = None
    tax_inclusive: bool = False

    supplier_id: Optional[int] = None
    supplier_product_code: Optional[str] = None
    lead_time: Optional[int] = None

    available_online: bool = False
    featured_product: bool = False
    return_allowed: bool = True
    cash_on_delivery: bool = True
    home_delivery_available: bool = True

    search_keywords: Optional[str] = None
    display_order: Optional[int] = None

    status: str = "active"

    barcode_required: bool = False
    batch_required: bool = False
    expiry_required: bool = False
    manufacturing_date_required: bool = False
    serial_number_required: bool = False

    remarks: Optional[str] = None

    tags: List[str] 

    product_images: Optional[List[Any]] = None

    created_by: Optional[int] = None
    created_date: Optional[datetime] = None

    modified_by: Optional[int] = None
    modified_date: Optional[datetime] = None

    is_deleted: bool = False



class UpdateProductResponse(BaseModel):

    product_id: int

    product_name: Optional[str] = None
    product_code: Optional[str] = None
    sku: Optional[str] = None
    barcode: Optional[str] = None

    category_id: Optional[int] = None
    sub_category_id: Optional[int] = None

    brand: Optional[str] = None
    description: Optional[str] = None

    unit: Optional[str] = None
    weight: Optional[float] = None
    weight_unit: Optional[str] = None

    length: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None

    color: Optional[str] = None
    size: Optional[str] = None

    manufacturer: Optional[str] = None
    country_of_origin: Optional[str] = None

    opening_stock: Optional[float] = None
    minimum_stock: Optional[float] = None
    maximum_stock: Optional[float] = None

    reorder_level: Optional[float] = None
    reorder_quantity: Optional[float] = None

    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    mrp: Optional[float] = None

    discount_percentage: Optional[float] = None
    discount_amount: Optional[float] = None

    currency: Optional[str] = None

    gst_applicable: Optional[bool] = None
    gst_percentage: Optional[float] = None
    hsn_code: Optional[str] = None
    tax_inclusive: Optional[bool] = None

    supplier_id: Optional[int] = None
    supplier_product_code: Optional[str] = None
    lead_time: Optional[int] = None

    available_online: Optional[bool] = None
    featured_product: Optional[bool] = None
    return_allowed: Optional[bool] = None
    cash_on_delivery: Optional[bool] = None
    home_delivery_available: Optional[bool] = None

    search_keywords: Optional[str] = None
    display_order: Optional[int] = None

    status: Optional[str] = None

    barcode_required: Optional[bool] = None
    batch_required: Optional[bool] = None
    expiry_required: Optional[bool] = None
    manufacturing_date_required: Optional[bool] = None
    serial_number_required: Optional[bool] = None

    remarks: Optional[str] = None

    tags: Optional[List[str]] = None

    product_images: Optional[List[Any]] = None

    modified_by: Optional[int] = None
    modified_date: Optional[datetime] = None

    is_deleted: Optional[bool] = None

class DeleteProductResponse(BaseModel):
    product_id : int
    modified_by : int
    modified_date: datetime
    