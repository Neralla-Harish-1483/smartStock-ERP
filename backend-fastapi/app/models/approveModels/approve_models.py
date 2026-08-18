from pydantic import BaseModel
from datetime import datetime

class StatusResponse(BaseModel):
    request_id: int
    request_number: str
    warehouse_id : int
    action_type: str
    remarks: str
    request_status: int
    modified_by: int
    modified_date: datetime

class SupplierStatusResponse(BaseModel):
    request_id : int
    request_status : int
    request_type : str
    request_number : str
    warehouse_id : int
    action_type : str
    modified_by : int
    modified_date : datetime
    remarks : str

class ManufacturerStatusResponse(BaseModel):
    manufacturer_id : int
    modified_by : int 
    request_status : int 
    action_type : str
    remarks : str
    request_type : str

    

