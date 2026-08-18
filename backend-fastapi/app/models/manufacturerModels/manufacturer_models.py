from pydantic import BaseModel
from typing import Optional, List

class BrandCreate(BaseModel):
    brand_name: str
    description: str
    category_id: int
    sub_category_id: int
    status: bool

class ManufacturerCreateResponse(BaseModel):
    # Basic Details
    manufacturer_name: str
    manufacturer_type_id: int
    business_name: str
    description: str
    website: str
    
    # Contact Details
    contact_person: str
    contact_number: int
    alternate_contact: int
    email: str
    
    # Address Details
    address: str
    area: str
    landmark: str
    city: str
    district: str
    state_id: int
    country_id: int
    pincode: str
    
    # Legal & Tax
    gst_number: str
    pan_number: str
    tax_registration_type_id: int
    business_registration_number: str
    
    # Manufacturing
    industry_type_id: int
    manufacturing_capability: str
    production_capacity: int
    capacity_unit_id: int
    
    # Brands - Nested list
    brands: List[BrandCreate]
    
    # Audit
    created_by: int



class ManufacturerUpdateResponse(BaseModel):
    # Basic Details
    manufacturer_id: int
    manufacturer_name: str
    manufacturer_type_id: int
    business_name: str
    description: str
    website: str
    
    # Contact Details
    contact_person: str
    contact_number: int
    alternate_contact: int
    email: str
    
    # Address Details
    address: str
    area: str
    landmark: str
    city: str
    district: str
    state_id: int
    country_id: int
    pincode: str
    
    # Legal & Tax
    gst_number: str
    pan_number: str
    tax_registration_type_id: int
    business_registration_number: str
    
    # Manufacturing
    industry_type_id: int
    manufacturing_capability: str
    production_capacity: int
    capacity_unit_id: int
    
    # Brands - Nested list
    brands: List[BrandCreate]
    
    # Audit
    created_by: int

class ManufacturerDeleteResponse(BaseModel):
    manufacturer_id : int 
    modified_by : int 
    
class ManufacturerOnboardingRequest(BaseModel):
    # Banking Details
    bank_name: str
    branch_name: str  # If your backend uses 'branch_name'
    account_number: str
    ifsc_code: str
    account_holder_name: str
    email: str
    contact_person : str
    contact_number : int
    created_by: int
    # Manufacturer Identification (read-only)
    manufacturer_id: Optional[int] = None
    manufacturer_code: Optional[str] = None
    manufacturer_name : str
    
    # Audit
    modified_by: int
    modified_date: str