# =============================================
# FILE: app/models/unit_models.py
# =============================================

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class UnitBase(BaseModel):
    unit_name: str
    abbreviation: Optional[str] = None
    is_active: Optional[bool] = True

class UnitCreate(UnitBase):
    pass

class UnitUpdate(BaseModel):
    unit_name: Optional[str] = None
    abbreviation: Optional[str] = None
    is_active: Optional[bool] = None

class UnitResponse(UnitBase):
    unit_id: int
    created_at: Optional[datetime] = None
    modified_at: Optional[datetime] = None

    class Config:
        from_attributes = True