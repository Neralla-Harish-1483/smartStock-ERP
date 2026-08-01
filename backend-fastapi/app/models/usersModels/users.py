from pydantic import BaseModel
from typing import Optional
from datetime import date
from datetime import datetime

class UserResponse(BaseModel):
    userid: Optional[int] = None

    employee_code: str

    username: str

    firstname: str

    lastname: Optional[str] = None

    mobilenumber: str

    password: str

    role_id: int

    designation: Optional[int] = None

    department: Optional[int] = None

    parent_user: Optional[int] = None

    profile_image: Optional[str] = None

    date_of_joining: date

    status: bool

    isactive: bool

    restrict_user: bool

    account_locked: bool

    email_verified: bool

    remarks: Optional[str] = None
    created_by : int
class UpdateUserRequest(BaseModel):

    userid: int

    employee_code: str

    username: str

    firstname: str

    lastname: Optional[str] = None

    mobilenumber: str

    password: Optional[str] = None

    role_id: int

    designation: Optional[int] = None

    department: Optional[int] = None

    parent_user: Optional[int] = None

    profile_image: Optional[str] = None

    date_of_joining: date

    status: bool

    isactive: bool

    restrict_user: bool

    account_locked: bool

    email_verified: bool

    remarks: Optional[str] = None

    modified_by: int

class ToggleStatus(BaseModel):
    userid : int
    status : bool
    modified_by : int
    
class DeleteResponse(BaseModel):
    userid : int
    modified_by : int




    