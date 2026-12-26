from datetime import date
from typing import Literal
from uuid import UUID
from pydantic import Field
from app.models.pharmacy import Form, Name, Code, Money, Quantity
from app.models.pharmacy_sales import BasketLine


class Category(Form):
    name: Code


class Expense(Form):
    category: Code
    day: date
    amount: Money
    reference: Code
    method: Literal["CASH","BANK","CARD","UPI"]
    months: int = Field(ge=1, le=36, default=1)
    note: Name
    receipt: str = Field(default="", max_length=2800000)


class Decision(Form):
    decision: Literal["APPROVED","REJECTED"]


class Account(Form):
    name: str = Field(min_length=1,max_length=150)
    licence: Code
    address: Name
    mobile: str = Field(pattern=r"^\+?[0-9]{7,18}$")
    representative: Quantity | None = None
    limit: Money
    discount: Money = Field(ge=0,lt=100)
    prices: dict[int,Money] = Field(default_factory=dict)


class Trade(Form):
    account: Quantity
    method: Literal["CASH","CARD","UPI","CREDIT"]
    due: date | None = None
    request_key: UUID
    lines: list[BasketLine] = Field(default_factory=list,max_length=100)
    ticket: Quantity | None = None


class SupplierPayment(Form):
    supplier: Quantity
    reference: Code
    method: Literal["CASH","BANK","CARD","UPI"]
    amount: Money
