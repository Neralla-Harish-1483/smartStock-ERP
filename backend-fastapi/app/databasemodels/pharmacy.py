from sqlalchemy import (

    Boolean, CheckConstraint, Column, Date, DateTime, ForeignKey, Integer,

    JSON, Numeric, String, UniqueConstraint, func,

)

from app.env import Base





class BranchRecord:

    id = Column(Integer, primary_key=True)

    store_id = Column(Integer, ForeignKey("t_stores.store_id"), nullable=False, index=True)

    created_by = Column(Integer, nullable=False)

    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())





class Medicine(BranchRecord, Base):

    __tablename__ = "t_pharmacy_medicines"

    __table_args__ = (

        UniqueConstraint("store_id", "product_id"),

        CheckConstraint("units_per_strip > 0 AND strips_per_box > 0"),

    )

    product_id = Column(Integer, ForeignKey("t_products.product_id"), nullable=False)
    pharmacy_category_id = Column(Integer, ForeignKey("t_pharmacy_categories.id"), nullable=False, index=True)

    generic_name = Column(String(160), nullable=False)

    manufacturer = Column(String(160), nullable=False)

    composition = Column(String(500), nullable=False)

    strength = Column(String(80), nullable=False)

    dosage_form = Column(String(80), nullable=False)

    hsn = Column(String(20), nullable=False)

    storage = Column(String(200), nullable=False)

    prescription = Column(Boolean, nullable=False)

    units_per_strip = Column(Integer, nullable=False)

    strips_per_box = Column(Integer, nullable=False)

    alert_days = Column(Integer, nullable=False)

    minimum_stock = Column(Integer, nullable=False)





class Supplier(BranchRecord, Base):

    __tablename__ = "t_pharmacy_suppliers"

    __table_args__ = (UniqueConstraint("store_id", "code"),)

    code = Column(String(50), nullable=False)

    name = Column(String(160), nullable=False)

    contact = Column(String(120), nullable=False)

    licence = Column(String(80), nullable=False)

    gstin = Column(String(20))





class Purchase(BranchRecord, Base):

    __tablename__ = "t_pharmacy_purchases"

    __table_args__ = (UniqueConstraint("store_id", "reference"),)

    supplier_id = Column(Integer, ForeignKey("t_pharmacy_suppliers.id"), nullable=False)

    reference = Column(String(60), nullable=False)

    lines = Column(JSON, nullable=False)

    cancelled = Column(Boolean, nullable=False, default=False)





class Batch(BranchRecord, Base):

    __tablename__ = "t_pharmacy_batches"

    __table_args__ = (

        UniqueConstraint("store_id", "medicine_id", "number", "purchase_id", "invoice"),

        CheckConstraint("quantity >= 0 AND quantity <= received AND received > 0"),

        CheckConstraint("expires > manufactured AND unit_cost >= 0"),

    )

    purchase_id = Column(Integer, ForeignKey("t_pharmacy_purchases.id"), nullable=False)

    medicine_id = Column(Integer, ForeignKey("t_pharmacy_medicines.id"), nullable=False)

    invoice = Column(String(80), nullable=False)

    number = Column(String(80), nullable=False)

    manufactured = Column(Date, nullable=False)

    expires = Column(Date, nullable=False)

    unit_cost = Column(Numeric(12, 2), nullable=False)

    received = Column(Integer, nullable=False)

    quantity = Column(Integer, nullable=False)

    state = Column(String(20), nullable=False)





class Movement(BranchRecord, Base):

    __tablename__ = "t_pharmacy_movements"

    batch_id = Column(Integer, ForeignKey("t_pharmacy_batches.id"), nullable=False)

    action = Column(String(20), nullable=False)

    delta = Column(Integer, nullable=False)

    balance = Column(Integer, nullable=False)

    reason = Column(String(300), nullable=False)

    temperature = Column(Numeric(5, 2))





TABLES = [model.__table__ for model in (Medicine, Supplier, Purchase, Batch, Movement)]





class Location(BranchRecord, Base):

    __tablename__ = "t_pharmacy_locations"

    __table_args__ = (UniqueConstraint("store_id", "path"),)

    parent_id = Column(Integer, ForeignKey("t_pharmacy_locations.id"))

    kind = Column(String(12), nullable=False)

    code = Column(String(24), nullable=False)

    path = Column(String(100), nullable=False)

    position = Column(Integer)





class Placement(BranchRecord, Base):

    __tablename__ = "t_pharmacy_placements"

    __table_args__ = (UniqueConstraint("store_id", "batch_id", "bin_id"), CheckConstraint("quantity >= 0"))

    batch_id = Column(Integer, ForeignKey("t_pharmacy_batches.id"), nullable=False)

    bin_id = Column(Integer, ForeignKey("t_pharmacy_locations.id"), nullable=False)

    quantity = Column(Integer, nullable=False)





class Transfer(BranchRecord, Base):

    __tablename__ = "t_pharmacy_transfers"

    __table_args__ = (CheckConstraint("quantity > 0"),)

    batch_id = Column(Integer, ForeignKey("t_pharmacy_batches.id"), nullable=False)

    source_id = Column(Integer, ForeignKey("t_pharmacy_locations.id"))

    destination_id = Column(Integer, ForeignKey("t_pharmacy_locations.id"))

    action = Column(String(20), nullable=False)

    quantity = Column(Integer, nullable=False)

    reason = Column(String(300), nullable=False)





RACK_TABLES = [model.__table__ for model in (Location, Placement, Transfer)]

TABLES.extend(RACK_TABLES)