from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class StoreOrderItemRequest(BaseModel):
    product_id: int = Field(gt=0)
    quantity: Decimal = Field(gt=0, max_digits=12, decimal_places=3)


class CustomerStoreOrderRequest(BaseModel):
    customer_name: str = Field(min_length=1, max_length=150)
    customer_mobile: str = Field(min_length=7, max_length=20)
    customer_email: Optional[str] = Field(default=None, max_length=150)
    fulfillment_type: Literal["PICKUP", "DELIVERY"] = "PICKUP"
    scheduled_for: Optional[datetime] = None
    delivery_address: Optional[str] = Field(default=None, max_length=1000)
    delivery_latitude: Optional[Decimal] = Field(default=None, ge=-90, le=90, max_digits=10, decimal_places=7)
    delivery_longitude: Optional[Decimal] = Field(default=None, ge=-180, le=180, max_digits=10, decimal_places=7)
    items: List[StoreOrderItemRequest] = Field(min_length=1, max_length=100)


class StoreCustomerRegisterRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=150)
    mobile: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=8, max_length=72)


class StoreCustomerLoginRequest(BaseModel):
    mobile: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=8, max_length=72)

class PosStoreOrderRequest(BaseModel):
    customer_name: Optional[str] = Field(default=None, max_length=150)
    customer_mobile: Optional[str] = Field(default=None, max_length=20)
    discount_amount: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    payment_method: Literal["CASH", "UPI"]
    items: List[StoreOrderItemRequest] = Field(min_length=1, max_length=100)


class StoreOrderStatusRequest(BaseModel):
    status: Literal["COMPLETED", "CANCELLED"]
    payment_method: Optional[Literal["CASH", "UPI"]] = None


class StoreInventoryUpdateRequest(BaseModel):
    stock_quantity: Decimal = Field(ge=0, max_digits=12, decimal_places=3)
    reorder_level: Decimal = Field(ge=0, max_digits=12, decimal_places=3)


class StoreSettingsUpdateRequest(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = None
    address_line1: Optional[str] = Field(default=None, max_length=255)
    area: Optional[str] = Field(default=None, max_length=150)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    contact_number: Optional[str] = Field(default=None, max_length=20)
    operating_hours: Optional[str] = Field(default=None, max_length=100)
    gst_enabled: Optional[bool] = None
    pickup_available: Optional[bool] = None
    accept_online_orders: Optional[bool] = None
    visible_to_customers: Optional[bool] = None
    minimum_order: Optional[Decimal] = Field(default=None, ge=0, max_digits=10, decimal_places=2)


class StoreProductCreateRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=200)
    category_id: Optional[int] = Field(default=None, gt=0)
    barcode: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    unit: Optional[str] = Field(default=None, max_length=50)
    purchase_price: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    selling_price: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    mrp: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    gst_percentage: Decimal = Field(default=Decimal("0"), ge=0, le=100, max_digits=5, decimal_places=2)
    tax_inclusive: bool = False
    available_online: bool = True
    image_url: Optional[str] = None
    opening_stock: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=3)
    reorder_level: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=3)


class StoreProductUpdateRequest(BaseModel):
    product_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    category_id: Optional[int] = Field(default=None, gt=0)
    barcode: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    unit: Optional[str] = Field(default=None, max_length=50)
    purchase_price: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    selling_price: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    mrp: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    gst_percentage: Optional[Decimal] = Field(default=None, ge=0, le=100, max_digits=5, decimal_places=2)
    tax_inclusive: Optional[bool] = None
    available_online: Optional[bool] = None
    image_url: Optional[str] = None


class StoreCategoryCreateRequest(BaseModel):
    category_name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None


class StoreCategoryUpdateRequest(BaseModel):
    category_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
