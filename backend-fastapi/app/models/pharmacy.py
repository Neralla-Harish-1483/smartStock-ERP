from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Code = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80, to_upper=True)]
Money = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]
Quantity = Annotated[int, Field(gt=0, le=999999999)]


class Form(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class MedicineForm(Form):
    product_name: Name
    generic_name: Name
    manufacturer: Name
    composition: str = Field(min_length=1, max_length=500)
    strength: str = Field(min_length=1, max_length=80)
    dosage_form: Code
    hsn: str = Field(pattern=r"^[0-9]{4,8}$")
    storage: str = Field(min_length=1, max_length=200)
    prescription: bool = True
    units_per_strip: int = Field(gt=0, le=10000)
    strips_per_box: int = Field(gt=0, le=10000)
    alert_days: int = Field(ge=0, le=3650)
    minimum_stock: int = Field(ge=0, le=999999999)
    category_id: int = Field(gt=0)
    barcode: str = Field(default="", max_length=100)
    unit: str = Field(min_length=1, max_length=50)
    selling_price: Money
    mrp: Money
    gst_percentage: Decimal = Field(ge=0, le=100, decimal_places=2)
    reorder_level: int = Field(ge=0, le=999999999)
    available_online: bool = False


class SupplierForm(Form):
    code: str = Field(min_length=1, max_length=50)
    name: Name
    contact: str = Field(min_length=1, max_length=120)
    licence: Code
    gstin: str = Field(default="", max_length=20)


class Line(Form):
    medicine_id: int = Field(gt=0)
    pack: Literal["unit", "strip", "box"]
    quantity: Quantity
    unit_cost: Money


class PurchaseForm(Form):
    supplier_id: int = Field(gt=0)
    reference: str = Field(min_length=1, max_length=60)
    lines: list[Line] = Field(min_length=1, max_length=100)


class ReceiptLine(Form):
    medicine_id: int = Field(gt=0)
    number: Code
    manufactured: date
    expires: date
    quantity: Quantity
    pack: Literal["unit", "strip", "box"]
    quarantine: bool = False


class Receipt(Form):
    invoice: Code
    batches: list[ReceiptLine] = Field(min_length=1, max_length=200)


class Adjustment(Form):
    action: Literal["DAMAGE", "RETURN", "QUARANTINE", "RECALL", "RELEASE", "TEMPERATURE"]
    quantity: int = Field(default=0, ge=0, le=999999999)
    reason: str = Field(min_length=1, max_length=300)
    temperature: Decimal | None = Field(default=None, ge=-150, le=150, decimal_places=2)
    source_id: int | None = Field(default=None, gt=0)


class NewLocation(Form):
    parent_id: int | None = Field(default=None, gt=0)
    code: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$")
    shelves: int = Field(default=0, ge=0, le=30)
    bins: int = Field(default=0, ge=0, le=30)


class RackPosition(Form):
    rack_id: int = Field(gt=0)
    position: int = Field(ge=1, le=36)


class StockMove(Form):
    batch_id: int = Field(gt=0)
    source_id: int | None = Field(default=None, gt=0)
    destination_id: int | None = Field(default=None, gt=0)
    quantity: Quantity
    reason: str = Field(min_length=1, max_length=300)
