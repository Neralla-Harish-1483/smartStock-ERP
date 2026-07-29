from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Date,
    Float
)
from sqlalchemy.sql import func
from app.env import Base
from app.env import Base
from sqlalchemy.sql import func


class TUsers(Base):

    __tablename__ = "t_users"

    userid = Column(Integer, primary_key=True, index=True)

    username = Column(String(150), unique=True, nullable=False)

    firstname = Column(String(100), nullable=False)

    lastname = Column(String(100))

    mobilenumber = Column(String(15))

    password = Column(String(255), nullable=False)

    role = Column(String(50), nullable=False)

    isactive = Column(Boolean, default=True)

    createddate = Column(DateTime(timezone=True), server_default=func.now())

    modifieddate = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )


class TWarehouse(Base):

    __tablename__ = "t_warehouse"

    warehouse_id = Column(Integer, primary_key=True, index=True)

    warehouse_name = Column(String(150), nullable=False)

    warehouse_code = Column(String(50), unique=True, nullable=False)

    warehouse_type = Column(String(50))

    description = Column(String(150))

    contact_person = Column(String(100))

    contact_number = Column(String(20))

    email = Column(String(150))

    address_line1 = Column(String(255))

    address_line2 = Column(String(255))

    city = Column(String(100), nullable=False)

    state = Column(String(100), nullable=False)

    country = Column(String(100), default="India")

    pincode = Column(String(10))

    latitude = Column(Integer)

    longitude = Column(Integer)

    total_area_sqft = Column(Integer)

    storage_capacity = Column(Integer)

    storage_unit = Column(String(30))

    number_of_racks = Column(Integer, default=0)

    number_of_sections = Column(Integer, default=0)

    temperature_control = Column(Boolean, default=False)

    cold_storage_available = Column(Boolean, default=False)

    security_available = Column(Boolean, default=False)

    # warehouse_manager_id = Column(
    #     Integer,
    #     ForeignKey("t_users.userid"),
    #     nullable=True
    # )

    opening_date = Column(Date)

    operating_hours = Column(String(100))

    is_active = Column(Boolean, default=True)

    is_deleted = Column(Boolean, default = False)

    created_by = Column(Integer)

    created_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    modified_by = Column(Integer)

    modified_date = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

class TWarehouseTypes(Base):

    __tablename__ = "t_warehouse_types"

    warehouse_type_id = Column(Integer, primary_key=True, index=True)
    warehouse_description = Column(String)
    is_active = Column(Boolean)