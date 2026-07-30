from pydantic import BaseModel
from typing import Optional
from datetime import date
from datetime import datetime

class RoleResponse(BaseModel):
    role_name : str
    role_description: str
    is_active: bool
    created_by: int
    created_date: datetime
    modified_by: int
    modified_date: datetime
    restrict_role: bool
    is_deleted : Optional[bool]

class GetRoleResponse(BaseModel):
    role_id : int
    modified_by: int

class RoleStatusUpdate(BaseModel):
    role_id : int
    modified_by : int
    is_active: bool
class EditRoleDetails(BaseModel):
    role_id : int
    role_name : str
    role_description: str
    is_active: bool
    modified_by : int
    modified_date : datetime
    restrict_role : bool