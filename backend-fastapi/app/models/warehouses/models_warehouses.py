from pydantic import BaseModel
from typing import Optional
from datetime import date
from datetime import datetime

class WarehouseResponse(BaseModel):

    warehouse_id: int

    warehouse_name: str
    warehouse_code: str
    warehouse_type: Optional[str]

    description: Optional[str]

    contact_person: Optional[str]
    contact_number: Optional[str]
    email: Optional[str]

    address_line1: Optional[str]
    address_line2: Optional[str]

    city: str
    state: str
    country: str
    pincode: Optional[str]

    latitude: Optional[float]
    longitude: Optional[float]

    total_area_sqft: Optional[float]
    storage_capacity: Optional[float]
    storage_unit: Optional[str]

    number_of_racks: int
    number_of_sections: int

    temperature_control: bool
    cold_storage_available: bool
    security_available: bool

    warehouse_manager_id: Optional[int]

    opening_date: Optional[datetime]
    operating_hours: Optional[str]

    is_active: bool

    created_by: Optional[int]
    created_date: Optional[datetime]
    modified_by: Optional[int]
    modified_date: Optional[datetime]

    class Config:
        from_attributes = True

class PincodeResponse(BaseModel):
    pincode : str

class DeleteWarehouseResponse(BaseModel):
    warehouse_id : int
    
class AddStaffToWarehouseRequest(BaseModel):
    userid: int
    warehouse_id: int
    role_id : int
    is_active : bool
    modified_by : int
    modified_date : datetime
class StaffStatusResponse(BaseModel):
    user_id : int
    is_active : bool
    modified_by: int
    modified_date: datetime
    
class StaffDeleteResponse(BaseModel):
    user_id : int
    modified_by : int
    modified_date: datetime