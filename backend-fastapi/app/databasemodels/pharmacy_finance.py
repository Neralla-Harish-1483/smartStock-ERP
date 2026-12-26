from sqlalchemy import Column, String, JSON, Date, UniqueConstraint
from app.env import Base
from app.databasemodels.pharmacy import BranchRecord


class Entry(BranchRecord, Base):
    __tablename__ = "t_pharmacy_journal"
    __table_args__ = (UniqueConstraint("store_id", "reference"),)
    reference = Column(String(200), nullable=False)
    day = Column(Date, nullable=False)
    kind = Column(String(20), nullable=False)
    details = Column(JSON, nullable=False)
