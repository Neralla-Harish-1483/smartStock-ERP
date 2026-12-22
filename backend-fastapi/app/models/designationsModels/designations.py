from typing import Optional

from pydantic import BaseModel, Field


class DesignationCreate(BaseModel):
    designation_name: str = Field(min_length=1, max_length=100)
    designation_code: str = Field(min_length=1, max_length=20)
    designation_description: Optional[str] = Field(default=None, max_length=255)
    is_active: bool = True


class DesignationUpdate(DesignationCreate):
    pass
