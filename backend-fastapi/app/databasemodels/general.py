from sqlalchemy import (Boolean,Column,ForeignKey,Integer,String,Text)
from datetime import datetime
from sqlalchemy.orm import relationship

from app.env import Base

class TCountries(Base):

    __tablename__ = "t_countries"

    country_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    country_name = Column(
        String(100),
        nullable=False,
        unique=True
    )

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )


class TStates(Base):

    __tablename__ = "t_states"

    state_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    country_id = Column(
        Integer,
        ForeignKey("t_countries.country_id"),
        nullable=False,
        index=True
    )

    state_name = Column(
        String(100),
        nullable=False
    )

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )

class TTaxRegistrationTypes(Base):

    __tablename__ = "t_tax_registration_types"

    tax_registration_type_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    tax_registration_code = Column(
        String(50),
        unique=True,
        nullable=False
    )

    tax_registration_name = Column(
        String(100),
        nullable=False
    )

    description = Column(Text)

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )

    # Relationship
    manufacturers = relationship(
        "TManufacturers",
        back_populates="tax_registration_type"
    )

class TIndustryTypes(Base):

    __tablename__ = "t_industry_types"

    industry_type_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    industry_code = Column(
        String(50),
        unique=True,
        nullable=False
    )

    industry_name = Column(
        String(100),
        nullable=False
    )

    description = Column(Text)

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )

    # Relationship
    manufacturers = relationship(
        "TManufacturers",
        back_populates="industry_type"
    )

class TCapacityUnits(Base):

    __tablename__ = "t_capacity_units"

    capacity_unit_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    capacity_unit_code = Column(
        String(50),
        unique=True,
        nullable=False
    )

    capacity_unit_name = Column(
        String(100),
        nullable=False
    )

    description = Column(Text)

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False
    )

    # Relationship
    manufacturers = relationship(
        "TManufacturers",
        back_populates="capacity_unit"
    )