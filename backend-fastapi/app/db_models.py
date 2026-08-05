from sqlalchemy import (Column,Integer,String,Boolean,DateTime,Date,Float,ForeignKey,Numeric,Time,)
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

    # ==========================
    # Primary Key
    # ==========================
    userid = Column(Integer, primary_key=True, index=True)

    # ==========================
    # Employee Details
    # ==========================
    employee_code = Column(String(20), unique=True)

    username = Column(String(150), unique=True, nullable=False)

    firstname = Column(String(100), nullable=False)

    lastname = Column(String(100))

    mobilenumber = Column(String(15))

    password = Column(String(255), nullable=False)

    # ==========================
    # Role
    # ==========================
    role_id = Column(
        Integer,
        ForeignKey("t_roles.role_id"),
        nullable=False
    )

    role_master = relationship(
        "TRoles",
        back_populates="users"
    )

    # ==========================
    # Organization Details
    # ==========================
    designation_id = Column(Integer)

    department_id = Column(Integer)

    date_of_joining = Column(Date)

    profile_image = Column(String(255))

    # ==========================
    # Reporting Manager
    # ==========================
    parent_user = Column(
        Integer,
        ForeignKey("t_users.userid")
    )

    reporting_manager = relationship(
        "TUsers",
        foreign_keys=[parent_user],
        remote_side=[userid]
    )

    warehouse_id = Column(
        Integer,
        ForeignKey("t_warehouse.warehouse_id"),
        nullable=True
    )
    warehouse = relationship(
        "TWarehouse",
        back_populates="users",
        foreign_keys=[warehouse_id]
    )

    # ==========================
    # Status
    # ==========================
    status = Column(Boolean, default=True)

    isactive = Column(Boolean, default=False)

    restrict_user = Column(Boolean, default=False)

    # ==========================
    # Security
    # ==========================
    last_login = Column(DateTime(timezone=True))

    failed_login_attempts = Column(Integer, default=0)

    account_locked = Column(Boolean, default=False)

    password_changed_on = Column(DateTime(timezone=True))

    email_verified = Column(Boolean, default=False)

    # ==========================
    # Soft Delete
    # ==========================
    is_deleted = Column(Boolean, default=False)

    # ==========================
    # Audit
    # ==========================
    created_by = Column(
        Integer,
        ForeignKey("t_users.userid")
    )

    createddate = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    modified_by = Column(
        Integer,
        ForeignKey("t_users.userid")
    )

    modifieddate = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    # ==========================
    # Audit Relationships
    # ==========================
    created_user = relationship(
        "TUsers",
        foreign_keys=[created_by],
        remote_side=[userid]
    )

    modified_user = relationship(
        "TUsers",
        foreign_keys=[modified_by],
        remote_side=[userid]
    )

    # ==========================
    # Remarks
    # ==========================
    remarks = Column(String(500))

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

    warehouse_manager_id = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=True
    )
    users = relationship(
        "TUsers",
        back_populates="warehouse",
        foreign_keys="TUsers.warehouse_id"
    )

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

# ============================================================
# NEW CATEGORY MODELS (Add this at the bottom of db_models.py)
# ============================================================

from sqlalchemy import Table, ForeignKey, Text, DECIMAL
from sqlalchemy.orm import relationship

# Association table for many-to-many (Category <-> Tags)
category_tags = Table(
    't_category_tags',
    Base.metadata,
    Column('category_id', Integer, ForeignKey('t_category.category_id', ondelete='CASCADE'), primary_key=True),
    Column('tag_id', Integer, ForeignKey('t_tags.tag_id', ondelete='CASCADE'), primary_key=True)
)

class TCategory(Base):
    __tablename__ = "t_category"
    
    # Primary Key
    category_id = Column(Integer, primary_key=True, index=True)
    
    # Category Information
    category_name = Column(String(255), nullable=False, unique=True)
    category_type = Column(String(100), nullable=False, default='General')
    category_code = Column(String(50), unique=True)
    display_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    description = Column(Text)
    
    # Image
    image_url = Column(String(500))
    
    # Inventory Settings
    default_unit = Column(String(50), default='Pieces')
    low_stock_alert = Column(Integer, default=0)
    reorder_level = Column(Integer, default=0)
    is_barcode_required = Column(Boolean, default=False)
    is_batch_required = Column(Boolean, default=False)
    is_expiry_required = Column(Boolean, default=False)
    is_manufacturing_required = Column(Boolean, default=False)
    is_stock_tracking_enabled = Column(Boolean, default=True)
    
    # Tax Information
    is_gst_applicable = Column(Boolean, default=False)
    gst_percentage = Column(DECIMAL(5,2), default=0.00)
    hsn_code = Column(String(20))
    
    # Marketplace Settings
    is_marketplace_visible = Column(Boolean, default=True)
    is_featured = Column(Boolean, default=False)
    is_discount_allowed = Column(Boolean, default=True)
    is_return_allowed = Column(Boolean, default=True)
    
    # Additional Information
    sort_priority = Column(Integer, default=0)
    remarks = Column(Text)
    
    # Parent Category (Hierarchy)
    parent_category_id = Column(Integer, ForeignKey('t_category.category_id', ondelete='SET NULL'))
    
    # Audit Fields
    created_by = Column(Integer)
    created_date = Column(DateTime, server_default=func.now())
    modified_by = Column(Integer)
    modified_date = Column(DateTime, onupdate=func.now())
    
    # Relationships
    parent = relationship("TCategory", remote_side=[category_id], backref="subcategories")
    tags = relationship("TTag", secondary=category_tags, backref="categories")


class TTag(Base):
    __tablename__ = "t_tags"
    
    tag_id = Column(Integer, primary_key=True, index=True)
    tag_name = Column(String(100), nullable=False, unique=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

# ============================================================
# APPEND THIS TO db_models.py (bottom of file)
# ============================================================

class TUnit(Base):
    __tablename__ = "t_units"

    unit_id = Column(Integer, primary_key=True, index=True)
    unit_name = Column(String(50), nullable=False, unique=True)
    abbreviation = Column(String(10))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    modified_at = Column(DateTime, onupdate=func.now())
class TDepartments(Base):

    __tablename__ = "t_departments"

    department_id = Column(Integer, primary_key=True, index=True)

    department_name = Column(String(100), unique=True, nullable=False)

    department_code = Column(String(20), unique=True, nullable=False)

    department_description = Column(String(255))

    is_active = Column(Boolean, default=True)

    is_deleted = Column(Boolean, default=False)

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
class TDesignations(Base):

    __tablename__ = "t_designations"

    designation_id = Column(Integer, primary_key=True, index=True)

    designation_name = Column(String(100), unique=True, nullable=False)

    designation_code = Column(String(20), unique=True, nullable=False)

    designation_description = Column(String(255))

    is_active = Column(Boolean, default=True)

    is_deleted = Column(Boolean, default=False)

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

class TStores(Base):

    __tablename__ = "t_stores"

    store_id = Column(Integer, primary_key=True, index=True)

    # Basic Information
    store_name = Column(String(150), nullable=False)
    display_name = Column(String(150))
    store_code = Column(String(50), unique=True, nullable=False)
    store_type = Column(String(100))
    business_type = Column(String(100))
    description = Column(Text)

    # Warehouse & Manager
    warehouse_id = Column(Integer, ForeignKey("t_warehouse.warehouse_id"))
    store_manager_id = Column(Integer, ForeignKey("t_users.userid"), nullable=True)

    # Owner Details
    owner_name = Column(String(150))
    owner_email = Column(String(150))
    owner_mobile = Column(String(20))
    alternate_mobile = Column(String(20))
    username = Column(String(100))

    # Contact Details
    contact_person = Column(String(100))
    contact_number = Column(String(20))
    email = Column(String(150))

    # Address
    address_line1 = Column(String(255))
    address_line2 = Column(String(255))
    area = Column(String(150))
    landmark = Column(String(255))
    city = Column(String(100))
    district = Column(String(100))
    state = Column(String(100))
    country = Column(String(100), default="India")
    pincode = Column(String(10))

    latitude = Column(String(50))
    longitude = Column(String(50))

    # Delivery
    delivery_radius = Column(Numeric(10, 2))
    delivery_available = Column(Boolean, default=False)
    pickup_available = Column(Boolean, default=False)

    minimum_order = Column(Numeric(10, 2))
    delivery_charge = Column(Numeric(10, 2))
    free_delivery_above = Column(Numeric(10, 2))

    # Working Hours
    opening_date = Column(Date)
    opening_time = Column(Time)
    closing_time = Column(Time)
    operating_hours = Column(String(100))
    weekly_off = Column(String(100))
    is_24x7 = Column(Boolean, default=False)

    # GST & Payment
    gst_enabled = Column(Boolean, default=False)
    payment_methods = Column(Text)
    bank_account = Column(String(100))

    # Customer Settings
    visible_to_customers = Column(Boolean, default=True)
    accept_online_orders = Column(Boolean, default=True)
    auto_accept_orders = Column(Boolean, default=False)
    return_policy = Column(Text)

    # Request Mapping
    request_id = Column(
        Integer,
        ForeignKey("t_store_onboarding_request.request_id"),
        nullable=True
    )

    request_number = Column(String(50))

    # Status
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)

    # Audit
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
class TStoreOnboardingRequest(Base):

    __tablename__ = "t_store_onboarding_request"

    request_id = Column(Integer, primary_key=True, index=True)

    request_number = Column(String(30), unique=True, nullable=False)

    warehouse_id = Column(
        Integer,
        ForeignKey("t_warehouse.warehouse_id"),
        nullable=False
    )

    requested_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=False
    )

    store_name = Column(String(150), nullable=False)

    store_type = Column(String(50), nullable=False)

    contact_person = Column(String(100), nullable=False)

    contact_number = Column(String(20), nullable=False)

    email = Column(String(150))

    address_line1 = Column(String(255), nullable=False)

    address_line2 = Column(String(255))

    city = Column(String(100), nullable=False)

    state = Column(String(100), nullable=False)

    country = Column(String(100), default="India")

    pincode = Column(String(10))

    latitude = Column(String(50))

    longitude = Column(String(50))

    expected_opening_date = Column(Date)

    operating_hours = Column(String(100))

    proposed_store_manager = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=True
    )

    justification = Column(Text)

    request_status = Column(
        String(30),
        default="Submitted"
    )

    admin_remarks = Column(Text)

    approved_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=True
    )

    approved_date = Column(DateTime)

    rejected_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=True
    )

    rejected_date = Column(DateTime)

    created_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=False
    )

    created_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    modified_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=True
    )

    modified_date = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    is_deleted = Column(
        Boolean,
        default=False
    )

    store_id = Column(
        Integer,
        ForeignKey("t_stores.store_id"),
        nullable=True
    )

class TApprovalStatus(Base):

    __tablename__ = "t_approval_status"

    approval_status_id = Column(Integer, primary_key=True, index=True)

    approval_name = Column(String(100), nullable=False)

    approval_description = Column(String(255))

    display_order = Column(Integer, nullable=False)

    is_active = Column(Boolean, default=True)

    is_deleted = Column(Boolean, default=False)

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
    
class TStoreOnboardingHistory(Base):

    __tablename__ = "t_store_onboarding_history"

    history_id = Column(Integer, primary_key=True, index=True)

    request_id = Column(
        Integer,
        ForeignKey("t_store_onboarding_request.request_id"),
        nullable=False
    )

    request_number = Column(String(30))

    warehouse_id = Column(
        Integer,
        ForeignKey("t_warehouse.warehouse_id")
    )

    store_id = Column(
        Integer,
        ForeignKey("t_stores.store_id"),
        nullable=True
    )

    action_type = Column(String(50), nullable=False)

    previous_status = Column(
        Integer,
        ForeignKey("t_approval_status.approval_status_id"),
        nullable=True
    )

    current_status = Column(
        Integer,
        ForeignKey("t_approval_status.approval_status_id"),
        nullable=False
    )

    remarks = Column(Text)

    action_by = Column(
        Integer,
        ForeignKey("t_users.userid"),
        nullable=False
    )

    action_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    created_by = Column(Integer)

    created_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    is_deleted = Column(Boolean, default=False)