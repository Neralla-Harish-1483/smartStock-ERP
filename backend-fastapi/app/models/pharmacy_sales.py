from datetime import date
from typing import Literal
from uuid import UUID
from pydantic import Field
from app.models.pharmacy import Form, Money, Quantity


class BasketLine(Form):
    medicine_id: int = Field(gt=0)
    quantity: Quantity
    pack: Literal["unit", "strip", "box"] = "unit"
    batch_id: int | None = Field(default=None, gt=0)


class Basket(Form):
    request_key: UUID
    name: str = Field(min_length=1, max_length=150)
    mobile: str = Field(default="", pattern=r"^(?:[+]?[0-9]{7,18})?$")
    channel: Literal["POS", "PICKUP", "DELIVERY"]
    address: str = Field(default="", max_length=500)
    lines: list[BasketLine] = Field(min_length=1, max_length=100)


class Review(Form):
    decision: Literal["APPROVE", "REJECT"]
    note: str = Field(min_length=1, max_length=300)
    valid_until: date | None = None


class Payment(Form):
    method: Literal["CASH", "CARD", "UPI", "CREDIT"]
    discount: Money = 0


class Reason(Form):
    note: str = Field(min_length=1, max_length=300)


class Register(Form):
    action: Literal["OPEN", "CLOSE"]
    amount: Money


class ReviewerAssignment(Form):
    username: str = Field(min_length=1, max_length=150)
    registration: str = Field(min_length=1, max_length=100)
    valid_until: date
    verified: Literal[True]
