from pydantic import Field
from app.models.pharmacy import Form


class PharmacyCategoryForm(Form):
    name: str = Field(min_length=2, max_length=100)
