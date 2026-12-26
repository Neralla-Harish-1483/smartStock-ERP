from pydantic import BaseModel, field_validator
from typing import Optional,List
from datetime import datetime
from datetime import date

class StoreRequestResponse(BaseModel):

    request_number: str

    warehouse_id: int

    requested_by: int

    store_name: str

    store_type: str
    business_type: Optional[int] = None

    contact_person: str

    contact_number: str

    email: Optional[str] = None

    address_line1: str

    address_line2: Optional[str] = None

    city: str

    state: str

    country: str

    pincode: str

    latitude: Optional[str] = None

    longitude: Optional[str] = None

    expected_opening_date: date

    operating_hours: Optional[str] = None

    proposed_store_manager: Optional[int] = None

    business_justification: str

    request_status: int

    created_by: int

    created_date: datetime


class CreateRequestResponse(BaseModel):

    # Store Information
    store_name: str
    store_code: Optional[str] = None
    display_name: Optional[str] = None
    store_type: str
    business_type: Optional[int] = None
    description: Optional[str] = None

    # Warehouse & Manager
    warehouse_id: int
    store_manager_id: Optional[int] = None

    # Owner Details
    owner_name: Optional[str] = None
    owner_email: Optional[str] = None
    owner_mobile: Optional[str] = None
    alternate_mobile: Optional[str] = None
    username: Optional[str] = None

    # Contact Details
    contact_person: str
    contact_number: str
    email: Optional[str] = None

    # Address
    address_line1: str
    address_line2: Optional[str] = None
    area: Optional[str] = None
    landmark: Optional[str] = None
    city: str
    district: Optional[str] = None
    state: str
    country: str
    pincode: str

    latitude: Optional[float] = None
    longitude: Optional[float] = None

    # Delivery Settings
    delivery_radius: Optional[float] = None
    delivery_available: bool = False
    pickup_available: bool = False

    minimum_order: Optional[float] = None
    delivery_charge: Optional[float] = None
    free_delivery_above: Optional[float] = None

    # Working Hours
    expected_opening_date: Optional[date] = None
    opening_time: Optional[str] = None
    closing_time: Optional[str] = None
    operating_hours: Optional[str] = None
    weekly_off: Optional[str] = None
    is_24x7: bool = False

    # GST & Payment
    gst_enabled: bool = False
    payment_methods: List[str] = []
    bank_account: Optional[str] = None

    # Customer Settings
    visible_to_customers: bool = True
    accept_online_orders: bool = True
    auto_accept_orders: bool = False
    return_policy: Optional[str] = None

    # Request Mapping (only set when the store comes from an onboarding request)
    request_id: Optional[int] = None
    request_number: Optional[str] = None

    # Audit
    created_by: int
    created_date: datetime
    modified_by: Optional[int] = None
    modified_date: Optional[datetime] = None

    is_active: bool = True
    is_deleted: bool = False

    # HTML inputs send "" when cleared, which is not a valid number/date/time
    @field_validator(
        "store_manager_id", "latitude", "longitude", "delivery_radius",
        "minimum_order", "delivery_charge", "free_delivery_above",
        "expected_opening_date", "opening_time", "closing_time",
        mode="before",
    )
    @classmethod
    def blank_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


class UpdateStoreRequest(CreateRequestResponse):

    store_id: int


class DeleteStoreRequest(BaseModel):

    store_id: int
    modified_by: Optional[int] = None
