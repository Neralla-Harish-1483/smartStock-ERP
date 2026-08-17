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

    manufacturer_type_id = Column(
        Integer,
        ForeignKey(
            "t_manufacturer_types.manufacturer_type_id"
        ),
        nullable=True,
        index=True,
    )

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
    state_id = Column(Integer,ForeignKey("t_states.state_id"))
    country_id = Column(Integer,ForeignKey("t_countries.country_id"))
    pincode = Column(String(20))

    # Legal / Tax Details
    gst_number = Column(String(50))
    pan_number = Column(String(20))

    tax_registration_type_id = Column(
        Integer,
        ForeignKey(
            "t_tax_registration_types.tax_registration_type_id"
        ),
        nullable=True,
    )

    business_registration_number = Column(String(100))

    # Manufacturing Details
    industry_type_id = Column(
        Integer,
        ForeignKey(
            "t_industry_types.industry_type_id"
        ),
        nullable=True,
    )

    manufacturing_capability = Column(Text)

    production_capacity = Column(
        Numeric(18, 2)
    )

    capacity_unit_id = Column(
        Integer,
        ForeignKey(
            "t_capacity_units.capacity_unit_id"
        ),
        nullable=True,
    )
    request_status = Column(Integer,ForeignKey("t_approval_status.approval_status_id"))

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

    # Relationships

    brands = relationship(
        "TBrands",
        back_populates="manufacturer",
    )

    manufacturer_type = relationship(
        "TManufacturerTypes",
        back_populates="manufacturers",
    )

    tax_registration_type = relationship(
        "TTaxRegistrationTypes",
        back_populates="manufacturers",
    )

    industry_type = relationship(
        "TIndustryTypes",
        back_populates="manufacturers",
    )

    capacity_unit = relationship(
        "TCapacityUnits",
        back_populates="manufacturers",
    )

    # bank details 
    bank_name = Column(String(300))
    bank_branch = Column(String(300))
    account_number = Column(String(300))
    ifsc_code = Column(String(300))
    account_holder_name = Column(String(300))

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
    category_id = Column(Integer,ForeignKey("t_category.category_id"))
    sub_category_id = Column(Integer,ForeignKey("t_category.category_id"))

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

class TManufacturerTypes(Base):
    __tablename__ = "t_manufacturer_types"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    manufacturer_type_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Manufacturer Type Details
    # ---------------------------------------------------------
    manufacturer_type_code = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    manufacturer_type_name = Column(
        String(100),
        nullable=False
    )

    manufacturer_type_description = Column(
        Text,
        nullable=True
    )

    display_order = Column(
        Integer,
        nullable=True
    )

    # ---------------------------------------------------------
    # Status
    # ---------------------------------------------------------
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

    # ---------------------------------------------------------
    # Audit Fields
    # ---------------------------------------------------------
    created_by = Column(
        Integer,
        nullable=True
    )

    created_date = Column(
        DateTime,
        default=datetime.now
    )

    modified_by = Column(
        Integer,
        nullable=True
    )

    modified_date = Column(
        DateTime,
        nullable=True
    )

    # Relationship
    manufacturers = relationship(
        "TManufacturers",
        back_populates="manufacturer_type"
    )


class TManufacturerHistory(Base):

    __tablename__ = "t_manufacturer_history"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    manufacturer_history_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Manufacturer
    # ---------------------------------------------------------
    manufacturer_id = Column(
        Integer,
        ForeignKey("t_manufacturers.manufacturer_id"),
        nullable=False,
        index=True
    )

    # ---------------------------------------------------------
    # Approval / Request Status
    # ---------------------------------------------------------
    request_status = Column(
        Integer,
        ForeignKey(
            "t_approval_status.approval_status_id"
        ),
        nullable=True,
        index=True
    )

    # ---------------------------------------------------------
    # Action Details
    # ---------------------------------------------------------
    action = Column(
        String(100),
        nullable=False
    )

    remarks = Column(
        Text,
        nullable=True
    )

    # ---------------------------------------------------------
    # Action Audit
    # ---------------------------------------------------------
    action_by = Column(
        Integer,
        nullable=True
    )

    action_date = Column(
        DateTime,
        default=datetime.now
    )

    # ---------------------------------------------------------
    # Created Audit
    # ---------------------------------------------------------
    created_by = Column(
        Integer,
        nullable=True
    )

    created_date = Column(
        DateTime,
        default=datetime.now
    )

    # ---------------------------------------------------------
    # Soft Delete
    # ---------------------------------------------------------
    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )