from typing import Optional

from pydantic import BaseModel, Field


class DepartmentCreate(BaseModel):
    department_name: str = Field(min_length=1, max_length=100)
    department_code: str = Field(min_length=1, max_length=20)
    department_description: Optional[str] = Field(default=None, max_length=255)
    is_active: bool = True


class DepartmentUpdate(DepartmentCreate):
    pass
