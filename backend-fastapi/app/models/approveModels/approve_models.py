from pydantic import BaseModel
from datetime import datetime

class StatusResponse(BaseModel):
    request_id: int
    request_status: int
    modified_by: int
    modified_date: datetime