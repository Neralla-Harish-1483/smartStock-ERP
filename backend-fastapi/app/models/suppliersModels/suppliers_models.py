from pydantic import BaseModel
from typing import Optional
from datetime import datetime,date

class SuppliersCreateResponse(BaseModel):
    supplier_name : str
    supplier_type: str
    business_name : str
    description : str
    contact_person : int
    contact_number : int 
    alternate_contact_number : str
    email : str
    website : str
    address_1 : str
    address_2 : str
    area: str
    landmark : str
    city : str
    district : str
    state : str
    country : str
    pincode : int 
    gst_number : int
    pan_number : str
    tax_resgistration_type : str
    bank_name : str
    account_number : str
    ifsc_code : str
    account_holder_name : str
    branch_name : str
    payment_terms : str
    credit_limit : str
    credit_days : int
    currency : str
    lead_time : int
    minimum_order_value : int
    minimum_order_quantity : int
    created_by : int
    

class SupplierRequestResponse(BaseModel):
    warehouse_id : int
    supplier_name : str
    supplier_type: str
    business_name : str
    description : str
    contact_person : int
    contact_number : int 
    alternate_contact_number : str
    email : str
    website : str
    address_1 : str
    address_2 : str
    area: str
    landmark : str
    city : str
    district : str
    state : str
    country : str
    pincode : int 
    gst_number : int
    pan_number : str
    tax_resgistration_type : str
    justification : str
    admin_remarks : str
    
