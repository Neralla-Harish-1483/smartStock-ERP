from sqlalchemy import (Column,Integer,String,Boolean,DateTime,Date,Float,ForeignKey,Numeric,Time,UniqueConstraint,Text)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.env import Base
from app.env import Base
from sqlalchemy.sql import func
from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB


class TManufacturers(Base):
    __tablename__ = "t_manufacturers"

    manufacturer_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    # Basic Details
    manufacturer_code = Column(
        String(50),
        unique=True,
        nullable=False,
    )

    manufacturer_name = Column(
        String(200),
        nullable=False,
    )

    manufacturer_type = Column(String(100))
    business_name = Column(String(200))
    description = Column(Text)
    website = Column(String(255))

    # Contact Details
    contact_person = Column(String(150))
    contact_number = Column(String(20))
    alternate_contact = Column(String(20))
    email = Column(String(150))

    # Address Details
    address = Column(String(250))
    area = Column(String(150))
    landmark = Column(String(150))
    city = Column(String(100))
    district = Column(String(100))
    state = Column(String(100))
    country = Column(String(100))
    pincode = Column(String(20))

    # Legal / Tax Details
    gst_number = Column(String(50))
    pan_number = Column(String(20))
    tax_registration_type = Column(String(100))
    business_registration_number = Column(String(100))

    # Manufacturing Details
    industry_type = Column(String(100))
    manufacturing_capability = Column(Text)
    production_capacity = Column(Numeric(18, 2))
    capacity_unit = Column(String(50))

    # Status
    status = Column(
        String(30),
        nullable=False,
        default="draft",
    )

    # Audit
    created_by = Column(Integer)
    created_date = Column(
        DateTime,
        server_default=func.current_timestamp(),
    )

    modified_by = Column(Integer)
    modified_date = Column(DateTime)

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False,
    )
     # Manufacturer -> Brands
    brands = relationship(
        "TBrands",
        back_populates="manufacturer"
    )


class TBrands(Base):
    __tablename__ = "t_brands"

    manufacturer_brand_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    # Manufacturer Reference
    manufacturer_id = Column(
        Integer,
        ForeignKey(
            "t_manufacturers.manufacturer_id"
        ),
        nullable=False
    )

    # Brand Details
    brand_code = Column(
        String(50),
        unique=True,
        nullable=False
    )

    brand_name = Column(
        String(150),
        nullable=False
    )

    description = Column(Text)

    logo_path = Column(Text)

    website = Column(String(255))

    # Status
    is_active = Column(
        Boolean,
        nullable=False,
        default=True
    )

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )

    # Audit
    created_by = Column(Integer)

    created_date = Column(
        DateTime,
        server_default=func.current_timestamp()
    )

    modified_by = Column(Integer)

    modified_date = Column(DateTime)

    # Relationship
    manufacturer = relationship(
        "TManufacturers",
        back_populates="brands"
    )

    # Composite Unique Constraint
    __table_args__ = (
        UniqueConstraint(
            "manufacturer_id",
            "brand_name",
            name="uq_manufacturer_brand_name"
        ),
    )