from typing import Optional

from pydantic import BaseModel, Field


class MasterTypeCreate(BaseModel):
    master_type_name: str = Field(min_length=1, max_length=100)
    master_type_description: Optional[str] = Field(default=None, max_length=255)


class MasterTypeUpdate(MasterTypeCreate):
    pass


class MasterCreate(BaseModel):
    master_type_id: int
    master_name: str = Field(min_length=1, max_length=100)
    master_code: str = Field(min_length=1, max_length=50)
    master_description: Optional[str] = Field(default=None, max_length=255)
    parent_master_id: Optional[int] = None


class MasterUpdate(MasterCreate):
    pass
