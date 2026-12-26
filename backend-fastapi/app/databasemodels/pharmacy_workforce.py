from sqlalchemy import (Boolean, Column, Date, DateTime, ForeignKey, Integer, JSON,
                        Numeric, String, Time, UniqueConstraint, CheckConstraint)
from app.env import Base
from app.databasemodels.pharmacy import BranchRecord


class Employee(BranchRecord, Base):
    __tablename__ = "t_pharmacy_employees"
    __table_args__ = (UniqueConstraint("store_id", "user_id"),)
    user_id = Column(Integer, ForeignKey("t_users.userid"))
    name = Column(String(150), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(150))
    department = Column(String(80), nullable=False)
    role = Column(String(40), nullable=False)
    permissions = Column(JSON, nullable=False)
    joined = Column(Date, nullable=False)
    ended = Column(Date)
    pay_type = Column(String(10), nullable=False)
    rate = Column(Numeric(12, 2), nullable=False)
    allowance = Column(Numeric(12, 2), nullable=False)
    overtime_rate = Column(Numeric(12, 2), nullable=False)

    @property
    def code(self):
        return f"RX-{self.store_id:04d}-{self.id:05d}"


class Shift(BranchRecord, Base):
    __tablename__ = "t_pharmacy_shifts"
    __table_args__ = (UniqueConstraint("store_id", "name"),)
    name = Column(String(80), nullable=False)
    start = Column(Time, nullable=False)
    end = Column(Time, nullable=False)
    break_minutes = Column(Integer, nullable=False)


class Workday(BranchRecord, Base):
    __tablename__ = "t_pharmacy_workdays"
    __table_args__ = (UniqueConstraint("store_id", "employee_id", "day"),)
    employee_id = Column(Integer, ForeignKey("t_pharmacy_employees.id"), nullable=False)
    shift_id = Column(Integer, ForeignKey("t_pharmacy_shifts.id"))
    day = Column(Date, nullable=False)
    status = Column(String(16), nullable=False)
    clock_in = Column(Time)
    clock_out = Column(Time)
    worked = Column(Integer, nullable=False)
    overtime = Column(Integer, nullable=False)


class Leave(BranchRecord, Base):
    __tablename__ = "t_pharmacy_leave"
    employee_id = Column(Integer, ForeignKey("t_pharmacy_employees.id"), nullable=False)
    start = Column(Date, nullable=False)
    end = Column(Date, nullable=False)
    paid = Column(Boolean, nullable=False)
    reason = Column(String(300), nullable=False)
    status = Column(String(16), nullable=False)
    decided_by = Column(Integer)


class Advance(BranchRecord, Base):
    __tablename__ = "t_pharmacy_advances"
    __table_args__ = (UniqueConstraint("store_id", "reference"), CheckConstraint("amount > 0"))
    employee_id = Column(Integer, ForeignKey("t_pharmacy_employees.id"), nullable=False)
    period = Column(Date, nullable=False)
    reference = Column(String(80), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)


class Payslip(BranchRecord, Base):
    __tablename__ = "t_pharmacy_payslips"
    __table_args__ = (UniqueConstraint("store_id", "employee_id", "period"),
                      UniqueConstraint("store_id", "payment_reference"))
    employee_id = Column(Integer, ForeignKey("t_pharmacy_employees.id"), nullable=False)
    period = Column(Date, nullable=False)
    status = Column(String(12), nullable=False)
    breakdown = Column(JSON, nullable=False)
    gross = Column(Numeric(12, 2), nullable=False)
    net = Column(Numeric(12, 2), nullable=False)
    approved_by = Column(Integer)
    approved_at = Column(DateTime(timezone=True))
    paid_by = Column(Integer)
    paid_at = Column(DateTime(timezone=True))
    payment_reference = Column(String(80))


class SalaryExpense(BranchRecord, Base):
    __tablename__ = "t_pharmacy_salary_expenses"
    payslip_id = Column(Integer, ForeignKey("t_pharmacy_payslips.id"), nullable=False, unique=True)
    period = Column(Date, nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)


class StaffEvent(BranchRecord, Base):
    __tablename__ = "t_pharmacy_staff_events"
    employee_id = Column(Integer, ForeignKey("t_pharmacy_employees.id"))
    action = Column(String(40), nullable=False)
    record = Column(String(150), nullable=False)


WORKFORCE_TABLES = [model.__table__ for model in
                    (Employee, Shift, Workday, Leave, Advance, Payslip, SalaryExpense, StaffEvent)]
