from pydantic import BaseModel
from typing import Optional
from datetime import datetime,date

class SuppliersCreateResponse(BaseModel):
    supplier_name: str
    supplier_type: str
    business_name: Optional[str] = ""
    description: Optional[str] = ""
    contact_person: str  # Changed from int to str
    contact_number: str  # Changed from int to str
    alternate_contact_number: Optional[str] = ""
    email: str
    website: Optional[str] = ""
    address_line1: str  # Changed from address_1
    address_line2: Optional[str] = ""  # Changed from address_2
    area: Optional[str] = ""
    landmark: Optional[str] = ""
    city: str
    district: Optional[str] = ""
    state: str
    country: str
    pincode: str  # Changed from int to str
    gst_number: Optional[str] = ""  # Changed from int to str, made optional
    pan_number: Optional[str] = ""
    tax_registration_type: Optional[str] = ""  # Fixed spelling
    bank_name: Optional[str] = ""
    account_number: Optional[str] = ""
    ifsc_code: Optional[str] = ""
    account_holder_name: Optional[str] = ""
    branch_name: Optional[str] = ""
    payment_terms: Optional[str] = ""
    credit_limit: Optional[float] = None  # Changed to Optional float
    credit_days: Optional[int] = 0
    currency: Optional[str] = "INR"
    lead_time: Optional[int] = 0
    minimum_order_value: Optional[float] = 0  # Changed to float for currency
    minimum_order_quantity: Optional[int] = 0
    created_by: int
    created_date : datetime
    warehouse_id: Optional[int] = None  # Added warehouse_id
    supplier_request_id : int
    
class SupplierRequestResponse(BaseModel):
    warehouse_id: int
    supplier_name: str
    supplier_type: str
    business_name: Optional[str] = ""
    description: Optional[str] = ""
    contact_person: str  # Changed from int to str
    contact_number: str  # Changed from int to str
    email: str
    website: Optional[str] = ""
    address_line1: str  # Changed from address_1
    address_line2: Optional[str] = ""  # Changed from address_2
    area: Optional[str] = ""
    landmark: Optional[str] = ""
    city: str
    district: Optional[str] = ""
    state: str
    country: str
    pincode: str  # Changed from int to str
    gst_number: Optional[str] = ""  # Changed from int to str, made optional
    pan_number: Optional[str] = ""
    tax_registration_type: Optional[str] = ""  # Fixed spelling
    justification: str  # This matches what you're sending as business_justification
    admin_remarks: Optional[str] = None  # Made optional with default None
    request_status: Optional[int] = 2  # Added request_status with default
    requested_by: Optional[int] = None  # Added requested_by
    created_by: Optional[int] = None  # Added created_by
    created_date: Optional[datetime] = None  # Added created_date
    modified_by: Optional[int] = None  # Added modified_by
    modified_date: Optional[datetime] = None  # Added modified_date
    request_type: Optional[str] = "supplier"  # Added request_type
    request_number: Optional[str] = None  # Added request_number
    documents: Optional[dict] = {}  # Added documents
    justification: str