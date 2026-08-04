from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from datetime import date

class StoreRequestResponse(BaseModel):

    request_number: str

    warehouse_id: int

    requested_by: int

    store_name: str

    store_type: str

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

    status: int

    created_by: int

    created_date: datetime