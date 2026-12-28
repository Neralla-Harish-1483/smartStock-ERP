from sqlalchemy import (Column,Integer,String,Boolean,DateTime,Date,Float,ForeignKey,Numeric,Time,UniqueConstraint)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.env import Base
from app.env import Base
from sqlalchemy.sql import func
from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB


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
    supplier_id = Column(Integer,ForeignKey("t_suppliers.supplier_id"))
    manufacturer_id = Column(Integer,ForeignKey("t_manufacturers.manufacturer_id"))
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
    request_status = Column(Integer,ForeignKey("t_approval_status.approval_status_id"))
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
    is_deleted = Column(Boolean , default = False)
    
    # Relationships
    parent = relationship("TCategory", remote_side=[category_id], backref="subcategories")
    tags = relationship("TTag", secondary=category_tags, backref="categories")

class TCategoryTypes(Base):
    __tablename__  = "t_category_types"
    category_type_id = Column(Integer,primary_key = True, index= True)
    type_name = Column(String(200))
    type_code = Column(String)
    display_order = Column(Integer,default = 0)
    is_active = Column(Boolean, default = False)
    is_deleted = Column(Boolean,default= False)
    created_by = Column(Integer)
    created_date = Column(DateTime, server_default = func.now())
    modified_by = Column(Integer)
    modified_date = Column(DateTime , server_default = func.now())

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
    abbreviation = Column(String(30))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    modified_at = Column(DateTime, onupdate=func.now())
    
class TGstrates(Base):
    __tablename__ = "t_gst_rates"

    gst_rate_id = Column(Integer,primary_key = True, index = True)
    gst_percentage = Column(Integer,nullable = False,unique = True)
    gst_label = Column(String(50))
    display_order = Column(Integer,default = 0)
    is_active = Column(Boolean,default = True)
    is_deleted = Column(Boolean,default = False)
    created_by = Column(Integer)
    created_date = Column(DateTime, server_default = func.now())
    modified_by = Column(Integer)
    modified_date = Column(DateTime,server_default = func.now())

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


class TMasterTypes(Base):
    __tablename__ = "t_mastertypes"

    master_type_id = Column(Integer, primary_key=True, index=True)
    master_type_name = Column(String(100), unique=True, nullable=False)
    master_type_description = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    is_deleted = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer)
    created_date = Column(DateTime(timezone=True), server_default=func.now())
    modified_by = Column(Integer)
    modified_date = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    items = relationship("TMasters", back_populates="master_type")


class TMasters(Base):
    __tablename__ = "t_masters"
    __table_args__ = (
        UniqueConstraint("master_type_id", "master_name", name="uq_masters_type_name"),
        UniqueConstraint("master_type_id", "master_code", name="uq_masters_type_code"),
    )

    master_id = Column(Integer, primary_key=True, index=True)
    master_type_id = Column(
        Integer,
        ForeignKey("t_mastertypes.master_type_id"),
        nullable=False,
        index=True,
    )
    parent_master_id = Column(
        Integer,
        ForeignKey("t_masters.master_id"),
        nullable=True,
        index=True,
    )
    master_name = Column(String(100), nullable=False)
    master_code = Column(String(50), nullable=False)
    master_description = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    is_deleted = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer)
    created_date = Column(DateTime(timezone=True), server_default=func.now())
    modified_by = Column(Integer)
    modified_date = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    master_type = relationship("TMasterTypes", back_populates="items")
    parent_master = relationship(
        "TMasters",
        remote_side=[master_id],
        back_populates="child_masters",
        foreign_keys=[parent_master_id],
    )
    child_masters = relationship(
        "TMasters",
        back_populates="parent_master",
        foreign_keys=[parent_master_id],
    )
    manufacturers = relationship(
        "TManufacturers",
        back_populates="manufacturer_type",
        foreign_keys="TManufacturers.manufacturer_type_id",
    )

class TStores(Base):

    __tablename__ = "t_stores"

    store_id = Column(Integer, primary_key=True, index=True)

    # Basic Information
    store_name = Column(String(150), nullable=False)
    display_name = Column(String(150))
    store_code = Column(String(50), unique=True, nullable=False)
    store_type = Column(String(100))
    business_type = Column(Integer, ForeignKey("t_masters.master_id"))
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
    business_type = Column(Integer, ForeignKey("t_masters.master_id"))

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

    # Store workflow status IDs (1-8) are independent of approval-status IDs.
    previous_status = Column(Integer, nullable=True)

    current_status = Column(Integer, nullable=False)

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


class TProducts(Base):

    __tablename__ = "t_products"

    # Primary Key
    product_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # Basic Product Information
    product_name = Column(
        String(200),
        nullable=False
    )

    product_code = Column(
        String(100),
        nullable=False,
        unique=True,
        index=True
    )

    sku = Column(
        String(100),
        nullable=False,
        unique=True,
        index=True
    )

    barcode = Column(
        String(100),
        unique=True,
        nullable=True
    )

    # Category
    category_id = Column(
        Integer,
        nullable=True
    )

    sub_category_id = Column(
        Integer,
        nullable=True
    )

    # Product Details
    brand = Column(
        String(150),
        nullable=True
    )

    description = Column(
        Text,
        nullable=True
    )

    unit = Column(
        String(50),
        nullable=True
    )

    # Weight
    weight = Column(
        Numeric(12, 3),
        nullable=True
    )

    weight_unit = Column(
        String(20),
        nullable=True
    )

    # Dimensions
    length = Column(
        Numeric(12, 3),
        nullable=True
    )

    width = Column(
        Numeric(12, 3),
        nullable=True
    )

    height = Column(
        Numeric(12, 3),
        nullable=True
    )

    # Product Variants
    color = Column(
        String(100),
        nullable=True
    )

    size = Column(
        String(100),
        nullable=True
    )

    # Manufacturer
    manufacturer = Column(
        String(200),
        nullable=True
    )

    country_of_origin = Column(
        String(100),
        nullable=True
    )

    # Stock Configuration
    opening_stock = Column(
        Numeric(14, 3),
        default=0
    )

    minimum_stock = Column(
        Numeric(14, 3),
        default=0
    )

    maximum_stock = Column(
        Numeric(14, 3),
        nullable=True
    )

    reorder_level = Column(
        Numeric(14, 3),
        default=0
    )

    reorder_quantity = Column(
        Numeric(14, 3),
        nullable=True
    )

    # Pricing
    purchase_price = Column(
        Numeric(12, 2),
        nullable=True
    )

    selling_price = Column(
        Numeric(12, 2),
        nullable=True
    )

    mrp = Column(
        Numeric(12, 2),
        nullable=True
    )

    discount_percentage = Column(
        Numeric(5, 2),
        nullable=True
    )

    discount_amount = Column(
        Numeric(12, 2),
        nullable=True
    )

    currency = Column(
        String(10),
        default="INR"
    )

    # GST / Tax
    gst_applicable = Column(
        Boolean,
        default=True
    )

    gst_percentage = Column(
        Numeric(5, 2),
        nullable=True
    )

    hsn_code = Column(
        String(20),
        nullable=True
    )

    tax_inclusive = Column(
        Boolean,
        default=False
    )

    # Supplier
    supplier_id = Column(
        Integer,
        nullable=True
    )

    supplier_product_code = Column(
        String(100),
        nullable=True
    )

    lead_time = Column(
        Integer,
        nullable=True
    )

    # Online / Sales Configuration
    available_online = Column(
        Boolean,
        default=False
    )

    featured_product = Column(
        Boolean,
        default=False
    )

    return_allowed = Column(
        Boolean,
        default=True
    )

    cash_on_delivery = Column(
        Boolean,
        default=False
    )

    home_delivery_available = Column(
        Boolean,
        default=False
    )

    # Inventory Tracking
    barcode_required = Column(
        Boolean,
        default=False
    )

    batch_required = Column(
        Boolean,
        default=False
    )

    expiry_required = Column(
        Boolean,
        default=False
    )

    manufacturing_date_required = Column(
        Boolean,
        default=False
    )

    serial_number_required = Column(
        Boolean,
        default=False
    )

    # Additional Information
    remarks = Column(
        Text,
        nullable=True
    )

    tags = Column(
        Text,
        nullable=True
    )

    search_keywords = Column(
        Text,
        nullable=True
    )

    display_order = Column(
        Integer,
        nullable=True
    )

    # Product Images
    # Store file paths/URLs, not the actual File objects.
    product_images = Column(
        Text,
        nullable=True
    )

    # Status
    status = Column(
        String(20),
        default="active"
    )

    is_store_local = Column(Boolean, nullable=False, default=False)

    # Audit Fields
    created_by = Column(
        Integer,
        nullable=True
    )

    created_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    modified_by = Column(
        Integer,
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

class TSupplierRequest(Base):

    __tablename__ = "t_supplier_request"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    supplier_request_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Request Details
    # ---------------------------------------------------------
    request_number = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    warehouse_id = Column(
        Integer,
        nullable=False
    )

    requested_by = Column(
        Integer,
        nullable=False
    )

    # ---------------------------------------------------------
    # Supplier Details
    # ---------------------------------------------------------
    supplier_name = Column(
        String(200),
        nullable=False
    )

    supplier_type = Column(
        String(100),
        nullable=True
    )

    business_name = Column(
        String(200),
        nullable=True
    )

    description = Column(
        Text,
        nullable=True
    )

    # ---------------------------------------------------------
    # Contact Details
    # ---------------------------------------------------------
    contact_person = Column(
        String(150),
        nullable=True
    )

    contact_number = Column(
        String(20),
        nullable=True
    )

    email = Column(
        String(150),
        nullable=True
    )

    website = Column(
        String(250),
        nullable=True
    )

    # ---------------------------------------------------------
    # Address Details
    # ---------------------------------------------------------
    address_line1 = Column(
        String(250),
        nullable=True
    )

    address_line2 = Column(
        String(250),
        nullable=True
    )

    area = Column(
        String(150),
        nullable=True
    )

    landmark = Column(
        String(150),
        nullable=True
    )

    city = Column(
        String(100),
        nullable=True
    )

    district = Column(
        String(100),
        nullable=True
    )

    state = Column(
        String(100),
        nullable=True
    )

    country = Column(
        String(100),
        nullable=True
    )

    pincode = Column(
        String(20),
        nullable=True
    )

    # ---------------------------------------------------------
    # Business / Tax Details
    # ---------------------------------------------------------
    gst_number = Column(
        String(50),
        nullable=True
    )

    pan_number = Column(
        String(20),
        nullable=True
    )

    tax_registration_type = Column(
        String(100),
        nullable=True
    )

    # ---------------------------------------------------------
    # Request Justification
    # ---------------------------------------------------------
    justification = Column(
        Text,
        nullable=True
    )

    # ---------------------------------------------------------
    # Approval
    # ---------------------------------------------------------
    request_status = Column(
        Integer,
        nullable=True
    )

    admin_remarks = Column(
        Text,
        nullable=True
    )

    approved_by = Column(
        Integer,
        nullable=True
    )

    approved_date = Column(
        DateTime,
        nullable=True
    )

    # ---------------------------------------------------------
    # Created Supplier
    # ---------------------------------------------------------
    supplier_id = Column(
        Integer,
        nullable=True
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

    is_deleted = Column(
        Boolean,
        default=False
    )
class TSuppliers(Base):

    __tablename__ = "t_suppliers"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    supplier_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Supplier Basic Details
    # ---------------------------------------------------------
    supplier_code = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    supplier_name = Column(
        String(200),
        nullable=False
    )

    supplier_type = Column(
        String(100),
        nullable=True
    )

    business_name = Column(
        String(200),
        nullable=True
    )

    description = Column(
        Text,
        nullable=True
    )

    # ---------------------------------------------------------
    # Contact Details
    # ---------------------------------------------------------
    contact_person = Column(
        String(150),
        nullable=True
    )

    contact_number = Column(
        String(20),
        nullable=True
    )

    alternate_contact_number = Column(
        String(20),
        nullable=True
    )

    email = Column(
        String(150),
        nullable=True
    )

    website = Column(
        String(250),
        nullable=True
    )

    # ---------------------------------------------------------
    # Address Details
    # ---------------------------------------------------------
    address_line1 = Column(
        String(250),
        nullable=True
    )

    address_line2 = Column(
        String(250),
        nullable=True
    )

    area = Column(
        String(150),
        nullable=True
    )

    landmark = Column(
        String(150),
        nullable=True
    )

    city = Column(
        String(100),
        nullable=True
    )

    district = Column(
        String(100),
        nullable=True
    )

    state = Column(
        String(100),
        nullable=True
    )

    country = Column(
        String(100),
        nullable=True
    )

    pincode = Column(
        String(20),
        nullable=True
    )

    # ---------------------------------------------------------
    # Tax Details
    # ---------------------------------------------------------
    gst_number = Column(
        String(50),
        nullable=True
    )

    pan_number = Column(
        String(20),
        nullable=True
    )

    tax_registration_type = Column(
        String(100),
        nullable=True
    )

    # ---------------------------------------------------------
    # Banking Details
    # ---------------------------------------------------------
    bank_name = Column(
        String(150),
        nullable=True
    )

    account_number = Column(
        String(100),
        nullable=True
    )

    ifsc_code = Column(
        String(20),
        nullable=True
    )

    account_holder_name = Column(
        String(150),
        nullable=True
    )

    branch_name = Column(
        String(150),
        nullable=True
    )

    # ---------------------------------------------------------
    # Payment / Purchase Configuration
    # ---------------------------------------------------------
    payment_terms = Column(
        String(100),
        nullable=True
    )

    credit_limit = Column(
        Integer,
        nullable=True
    )

    credit_days = Column(
        Integer,
        nullable=True
    )

    currency = Column(
        String(10),
        nullable=True,
        default="INR"
    )

    lead_time = Column(
        Integer,
        nullable=True
    )

    minimum_order_value = Column(
        Integer,
        nullable=True
    )

    minimum_order_quantity = Column(
        Integer,
        nullable=True
    )

    # ---------------------------------------------------------
    # Status
    # ---------------------------------------------------------
    is_active = Column(
        Boolean,
        default=True
    )

    is_deleted = Column(
        Boolean,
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
        default=func.now(),
        nullable=True
    )

    modified_by = Column(
        Integer,
        nullable=True
    )

    modified_date = Column(
        DateTime,
        default=func.now(),
        onupdate=func.now(),
        nullable=True
    )
    
class TSupplierRequestHistory(Base):

    __tablename__ = "t_supplier_request_history"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    history_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Supplier Request Reference
    # ---------------------------------------------------------
    supplier_request_id = Column(
        Integer,
        nullable=False,
        index=True
    )

    # ---------------------------------------------------------
    # Request Status
    # ---------------------------------------------------------
    request_status = Column(
        Integer,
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
    # Action User
    # ---------------------------------------------------------
    action_by = Column(
        Integer,
        nullable=True,
        index=True
    )

    action_date = Column(
        DateTime,
        default=datetime.now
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

    # ---------------------------------------------------------
    # Soft Delete
    # ---------------------------------------------------------
    is_deleted = Column(
        Boolean,
        default=False
    )

class TSupplierProducts(Base):

    __tablename__ = "t_supplier_products"

    supplier_product_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    supplier_id = Column(
        Integer,
        ForeignKey("t_suppliers.supplier_id"),
        nullable=False
    )

    product_id = Column(
        Integer,
        ForeignKey("t_products.product_id"),
        nullable=False
    )

    supplier_product_code = Column(
        String(100),
        nullable=True
    )

    supplier_product_name = Column(
        String(200),
        nullable=True
    )

    purchase_price = Column(
        Numeric(12, 2),
        nullable=True
    )

    minimum_order_quantity = Column(
        Numeric(12, 2),
        nullable=True
    )

    maximum_order_quantity = Column(
        Numeric(12, 2),
        nullable=True
    )

    lead_time_days = Column(
        Integer,
        nullable=True
    )

    unit = Column(
        String(50),
        nullable=True
    )

    is_preferred_supplier = Column(
        Boolean,
        default=False
    )

    is_active = Column(
        Boolean,
        default=True
    )

    is_deleted = Column(
        Boolean,
        default=False
    )

    remarks = Column(
        String(500),
        nullable=True
    )

    created_by = Column(
        Integer,
        nullable=True
    )

    created_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    modified_by = Column(
        Integer,
        nullable=True
    )

    modified_date = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "supplier_id",
            "product_id",
            name="uq_supplier_product"
        ),
    )

class TWarehouseProducts(Base):
    __tablename__ = "t_warehouse_products"

    # -----------------------------------------------------
    # Primary Key
    # -----------------------------------------------------
    warehouse_product_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # -----------------------------------------------------
    # References
    # -----------------------------------------------------
    warehouse_id = Column(
        Integer,
        nullable=False
    )

    product_id = Column(
        Integer,
        nullable=False
    )

    # -----------------------------------------------------
    # Stock Details
    # -----------------------------------------------------
    stock_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    reserved_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    available_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    # -----------------------------------------------------
    # Inventory Settings
    # -----------------------------------------------------
    minimum_stock = Column(
        Numeric(12, 3),
        default=0
    )

    maximum_stock = Column(
        Numeric(12, 3),
        nullable=True
    )

    reorder_level = Column(
        Numeric(12, 3),
        default=0
    )

    reorder_quantity = Column(
        Numeric(12, 3),
        nullable=True
    )

    # -----------------------------------------------------
    # Location
    # -----------------------------------------------------
    location = Column(
        String(100),
        nullable=True
    )

    # -----------------------------------------------------
    # Status
    # -----------------------------------------------------
    is_active = Column(
        Boolean,
        default=True
    )

    is_deleted = Column(
        Boolean,
        default=False
    )

    # -----------------------------------------------------
    # Audit Fields
    # -----------------------------------------------------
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

    # -----------------------------------------------------
    # Unique Constraint
    # -----------------------------------------------------
    __table_args__ = (
        UniqueConstraint(
            "warehouse_id",
            "product_id",
            name="uq_warehouse_product"
        ),
    )

class TStoreProducts(Base):
    __tablename__ = "t_store_products"

    # -----------------------------------------------------
    # Primary Key
    # -----------------------------------------------------
    store_product_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # -----------------------------------------------------
    # References
    # -----------------------------------------------------
    store_id = Column(
        Integer,
        nullable=False
    )

    product_id = Column(
        Integer,
        nullable=False
    )

    # -----------------------------------------------------
    # Stock Details
    # -----------------------------------------------------
    stock_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    reserved_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    available_quantity = Column(
        Numeric(12, 3),
        default=0
    )

    # -----------------------------------------------------
    # Inventory Settings
    # -----------------------------------------------------
    minimum_stock = Column(
        Numeric(12, 3),
        default=0
    )

    maximum_stock = Column(
        Numeric(12, 3),
        nullable=True
    )

    reorder_level = Column(
        Numeric(12, 3),
        default=0
    )

    reorder_quantity = Column(
        Numeric(12, 3),
        nullable=True
    )

    # -----------------------------------------------------
    # Location
    # -----------------------------------------------------
    location = Column(
        String(100),
        nullable=True
    )

    # -----------------------------------------------------
    # Status
    # -----------------------------------------------------
    is_active = Column(
        Boolean,
        default=True
    )

    is_deleted = Column(
        Boolean,
        default=False
    )

    # -----------------------------------------------------
    # Audit Fields
    # -----------------------------------------------------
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

    # -----------------------------------------------------
    # Unique Constraint
    # -----------------------------------------------------
    __table_args__ = (
        UniqueConstraint(
            "store_id",
            "product_id",
            name="uq_store_product"
        ),
    )

class TStoreCategories(Base):
    __tablename__ = "t_store_categories"
    __table_args__ = (
        UniqueConstraint(
            "store_id",
            "source_category_id",
            name="uq_store_source_category",
        ),
    )

    store_category_id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("t_stores.store_id"), nullable=False, index=True)
    source_category_id = Column(Integer, ForeignKey("t_category.category_id"))
    category_name = Column(String(255), nullable=False)
    description = Column(Text)
    is_active = Column(Boolean, nullable=False, default=True)
    is_deleted = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer, ForeignKey("t_users.userid"))
    created_date = Column(DateTime(timezone=True), server_default=func.now())
    modified_by = Column(Integer, ForeignKey("t_users.userid"))
    modified_date = Column(DateTime(timezone=True), onupdate=func.now())


class TStoreProductDetails(Base):
    __tablename__ = "t_store_product_details"
    __table_args__ = (
        UniqueConstraint("store_id", "product_id", name="uq_store_product_details"),
    )

    store_product_detail_id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("t_stores.store_id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("t_products.product_id"), nullable=False, index=True)
    store_category_id = Column(Integer, ForeignKey("t_store_categories.store_category_id"))
    product_name = Column(String(200), nullable=False)
    barcode = Column(String(100))
    description = Column(Text)
    unit = Column(String(50))
    purchase_price = Column(Numeric(12, 2))
    selling_price = Column(Numeric(12, 2), nullable=False, default=0)
    mrp = Column(Numeric(12, 2))
    gst_percentage = Column(Numeric(5, 2), nullable=False, default=0)
    tax_inclusive = Column(Boolean, nullable=False, default=False)
    available_online = Column(Boolean, nullable=False, default=True)
    featured_product = Column(Boolean, nullable=False, default=False)
    is_active = Column(Boolean, nullable=False, default=True)
    is_deleted = Column(Boolean, nullable=False, default=False)
    created_by = Column(Integer, ForeignKey("t_users.userid"))
    created_date = Column(DateTime(timezone=True), server_default=func.now())
    modified_by = Column(Integer, ForeignKey("t_users.userid"))
    modified_date = Column(DateTime(timezone=True), onupdate=func.now())


class TStoreCustomers(Base):
    __tablename__ = "t_store_customers"

    customer_id = Column(Integer, primary_key=True, index=True)
    mobile = Column(String(20), nullable=False, unique=True, index=True)
    display_name = Column(String(150))
    password_hash = Column(String(255))
    is_active = Column(Boolean, nullable=False, default=True)
    created_date = Column(DateTime(timezone=True), server_default=func.now())


class TStoreOrders(Base):
    __tablename__ = "t_store_orders"
    __table_args__ = (UniqueConstraint("request_idempotency_key", name="uq_t_store_orders_request_idempotency_key"),)

    order_id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(60), nullable=False, unique=True, index=True)
    store_id = Column(Integer, ForeignKey("t_stores.store_id"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("t_store_customers.customer_id"), index=True)
    order_source = Column(String(20), nullable=False)
    customer_name = Column(String(150), nullable=False)
    customer_mobile = Column(String(20))
    customer_email = Column(String(150))
    status = Column(String(20), nullable=False, default="NEW")
    payment_method = Column(String(30), nullable=False)
    payment_status = Column(String(20), nullable=False, default="UNPAID")
    paid_date = Column(DateTime(timezone=True))
    fulfillment_type = Column(String(20), nullable=False, default="PICKUP")
    scheduled_for = Column(DateTime(timezone=True))
    delivery_address = Column(Text)
    delivery_provider = Column(String(30))
    delivery_request_id = Column(String(36), index=True)
    delivery_state = Column(String(40))
    delivery_latitude = Column(Numeric(10, 7))
    delivery_longitude = Column(Numeric(10, 7))
    request_idempotency_key = Column(String(160))
    request_fingerprint = Column(String(64))
    delivery_fee = Column(Numeric(12, 2), nullable=False, default=0)
    subtotal = Column(Numeric(12, 2), nullable=False)
    discount_amount = Column(Numeric(12, 2), nullable=False, default=0)
    tax_amount = Column(Numeric(12, 2), nullable=False, default=0)
    total_amount = Column(Numeric(12, 2), nullable=False)
    created_by = Column(Integer, ForeignKey("t_users.userid"))
    created_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class TStoreOrderItems(Base):
    __tablename__ = "t_store_order_items"

    order_item_id = Column(Integer, primary_key=True, index=True)
    order_id = Column(
        Integer,
        ForeignKey("t_store_orders.order_id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    product_id = Column(Integer, ForeignKey("t_products.product_id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    quantity = Column(Numeric(12, 3), nullable=False)
    unit_price = Column(Numeric(12, 2), nullable=False)
    gst_percentage = Column(Numeric(5, 2), nullable=False, default=0)
    line_total = Column(Numeric(12, 2), nullable=False)

class TProductRequests(Base):
    __tablename__ = "t_product_requests"

    # ---------------------------------------------------------
    # Primary Key
    # ---------------------------------------------------------
    product_request_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ---------------------------------------------------------
    # Request Details
    # ---------------------------------------------------------
    request_number = Column(
        String(50),
        nullable=False,
        unique=True,
        index=True
    )

    request_type = Column(
        String(30),
        nullable=False
    )
    # SUPPLIER
    # STORE
    # WAREHOUSE

    # ---------------------------------------------------------
    # Location / Requester
    # ---------------------------------------------------------
    warehouse_id = Column(
        Integer,
        nullable=False
    )

    store_id = Column(
        Integer,
        nullable=True
    )

    supplier_id = Column(
        Integer,
        nullable=True
    )

    requested_by = Column(
        Integer,
        nullable=False
    )

    # ---------------------------------------------------------
    # Requested Products
    # ---------------------------------------------------------
    products = Column(
        JSONB,
        nullable=False
    )

    # Example:
    #
    # [
    #     {
    #         "product_id": 1,
    #         "product_name": "Organic Carrot",
    #         "product_code": "PRD-001",
    #         "sku": "CAR-001",
    #         "requested_quantity": 100,
    #         "unit": "kg",
    #         "remarks": "Fresh stock required"
    #     }
    # ]

    # ---------------------------------------------------------
    # Request Information
    # ---------------------------------------------------------
    request_reason = Column(
        Text,
        nullable=True
    )

    # ---------------------------------------------------------
    # Approval / Status
    # ---------------------------------------------------------
    request_status = Column(
        Integer,
        nullable=True
    )

    admin_remarks = Column(
        Text,
        nullable=True
    )

    approved_by = Column(
        Integer,
        nullable=True
    )

    approved_date = Column(
        DateTime,
        nullable=True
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

    # ---------------------------------------------------------
    # Soft Delete
    # ---------------------------------------------------------
    is_deleted = Column(
        Boolean,
        default=False
    )
