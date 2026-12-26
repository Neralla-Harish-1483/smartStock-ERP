from sqlalchemy import (Column, Integer, String, Date, DateTime, ForeignKey, LargeBinary,
                        JSON, Numeric, Boolean, UniqueConstraint, func)
from sqlalchemy.orm import deferred
from app.databasemodels.pharmacy import BranchRecord
from app.env import Base


class Reviewer(BranchRecord, Base):
    __tablename__ = "t_pharmacy_reviewers"
    __table_args__ = (UniqueConstraint("store_id", "user_id"),)
    user_id = Column(Integer, ForeignKey("t_users.userid"), nullable=False)
    registration = Column(String(100), nullable=False)
    valid_until = Column(Date, nullable=False)
    active = Column(Boolean, nullable=False, default=False)


class Ticket(BranchRecord, Base):
    __tablename__ = "t_pharmacy_tickets"
    __table_args__ = (UniqueConstraint("store_id", "request_key"),)
    request_key = Column(String(64), nullable=False)
    customer_id = Column(Integer, ForeignKey("t_store_customers.customer_id"))
    name = Column(String(150), nullable=False)
    mobile = Column(String(20))
    address = Column(String(500))
    channel = Column(String(16), nullable=False)
    status = Column(String(20), nullable=False)
    lines = Column(JSON, nullable=False)
    fee = Column(Numeric(12, 2), nullable=False)
    image = deferred(Column(LargeBinary))
    mime = Column(String(16))
    reviewer_id = Column(Integer)
    review_note = Column(String(300))
    valid_until = Column(Date)
    order_id = Column(Integer, ForeignKey("t_store_orders.order_id"), unique=True)
    invoice = Column(JSON)


class Counter(BranchRecord, Base):
    __tablename__ = "t_pharmacy_counters"
    opening = Column(Numeric(12, 2), nullable=False)
    closing = Column(Numeric(12, 2))
    expected = Column(Numeric(12, 2))
    closed_at = Column(DateTime(timezone=True))


class SaleEvent(BranchRecord, Base):
    __tablename__ = "t_pharmacy_sale_events"
    ticket_id = Column(Integer, ForeignKey("t_pharmacy_tickets.id"))
    counter_id = Column(Integer, ForeignKey("t_pharmacy_counters.id"))
    action = Column(String(24), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    method = Column(String(20))
    note = Column(String(300))


SALES_TABLES = [m.__table__ for m in (Reviewer, Ticket, Counter, SaleEvent)]
