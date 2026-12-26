from sqlalchemy import Column, ForeignKey, Integer, String, UniqueConstraint
from app.databasemodels.pharmacy import BranchRecord
from app.env import Base


class PharmacyCategory(BranchRecord, Base):
    __tablename__ = "t_pharmacy_categories"
    __table_args__ = (
        UniqueConstraint("store_id", "name"),
        UniqueConstraint("store_id", "store_category_id"),
    )
    name = Column(String(100), nullable=False)
    store_category_id = Column(Integer, ForeignKey("t_store_categories.store_category_id"), nullable=False)
