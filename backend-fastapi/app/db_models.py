from sqlalchemy import (Column,Integer,String,Boolean,DateTime,Date,Float,ForeignKey)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.env import Base
from app.env import Base
from sqlalchemy.sql import func

class TRoles(Base):

    __tablename__ = "t_roles"

    role_id = Column(Integer, primary_key=True, index=True)
    role_name = Column(String(100), unique=True, nullable=False)
    role_description = Column(String(255))
    is_active = Column(Boolean, default=True)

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

    restrict_role = Column(Boolean, default=False)

    role_permissions = relationship(
        "TRolePermissions",
        back_populates="role"
    )

    users = relationship(
        "TUsers",
        back_populates="role_master"
    )
class TPermissions(Base):

    __tablename__ = "t_permissions"

    permission_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    permission_name = Column(
        String(150),
        nullable=False
    )

    module_name = Column(
        String(150),
        nullable=False
    )

    description = Column(
        String(255)
    )

    role_permissions = relationship(
        "TRolePermissions",
        back_populates="permission"
    )
    
class TRolePermissions(Base):

    __tablename__ = "t_role_permissions"

    role_permission_id = Column(Integer, primary_key=True, index=True)

    role_id = Column(
        Integer,
        ForeignKey("t_roles.role_id"),
        nullable=False
    )

    permission_id = Column(
        Integer,
        ForeignKey("t_permissions.permission_id"),
        nullable=False
    )

    can_view = Column(Boolean, default=False)
    can_add = Column(Boolean, default=False)
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    can_approve = Column(Boolean, default=False)

    # -----------------------------
    # Relationships
    # -----------------------------

    role = relationship(
        "TRoles",
        back_populates="role_permissions"
    )

    permission = relationship(
        "TPermissions",
        back_populates="role_permissions"
    )

class TUsers(Base):

    __tablename__ = "t_users"

    userid = Column(Integer, primary_key=True, index=True)

    username = Column(String(150), unique=True)

    firstname = Column(String(100))

    lastname = Column(String(100))

    mobilenumber = Column(String(15))

    password = Column(String(255))

    role = Column(String(50))

    role_id = Column(
        Integer,
        ForeignKey("t_roles.role_id")
    )

    isactive = Column(Boolean, default=True)

    role_master = relationship(
        "TRoles",
        back_populates="users"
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