from decimal import Decimal
from datetime import date, time
from typing import Literal
from pydantic import Field
from app.models.pharmacy import Form, Money


class StaffForm(Form):
    name: str = Field(min_length=1, max_length=150)
    phone: str = Field(pattern=r"^\+?[0-9]{7,18}$")
    email: str = Field(default="", max_length=150)
    username: str = Field(default="", max_length=150)
    department: str = Field(min_length=1, max_length=80)
    role: str
    permissions: list[str] | None = None
    joined: date
    pay_type: Literal["MONTHLY", "DAILY"]
    rate: Money
    allowance: Money = Decimal(0)
    overtime_rate: Money = Decimal(0)


class Employment(Form):
    active: bool
    last_day: date | None = None


class ShiftForm(Form):
    name: str = Field(min_length=1, max_length=80)
    start: time
    end: time
    break_minutes: int = Field(ge=0, le=720, default=0)


class Attendance(Form):
    employee_id: int = Field(gt=0)
    shift_id: int | None = Field(default=None, gt=0)
    day: date
    through: date | None = None
    status: Literal["SCHEDULED", "PRESENT", "ABSENT", "OFF"]
    clock_in: time | None = None
    clock_out: time | None = None


class RequestLeave(Form):
    employee_id: int = Field(gt=0)
    start: date
    end: date
    reason: str = Field(min_length=1,max_length=300)
    paid: bool


class Decision(Form):
    decision: Literal["APPROVED", "REJECTED"]


class PayForm(Form):
    employee_id: int = Field(gt=0)
    period: date
    incentive: Money = Decimal(0)
    statutory: Money = Decimal(0)
    statutory_note: str = Field(default="",max_length=180)
    deduction: Money = Decimal(0)
    deduction_note: str = Field(default="",max_length=180)


class SalaryAdvance(Form):
    employee_id: int = Field(gt=0)
    period: date
    amount: Money
    reference: str = Field(min_length=1,max_length=80)


class PaymentForm(Form):
    reference: str = Field(min_length=1,max_length=80)
