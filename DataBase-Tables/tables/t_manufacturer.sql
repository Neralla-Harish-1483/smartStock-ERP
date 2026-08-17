CREATE TABLE t_manufacturers (
    manufacturer_id SERIAL PRIMARY KEY,

    -- Basic Details
    manufacturer_code VARCHAR(50) UNIQUE NOT NULL,
    manufacturer_name VARCHAR(200) NOT NULL,
    manufacturer_type VARCHAR(100),
    business_name VARCHAR(200),
    description TEXT,
    website VARCHAR(255),

    -- Contact Details
    contact_person VARCHAR(150),
    contact_number VARCHAR(20),
    alternate_contact VARCHAR(20),
    email VARCHAR(150),

    -- Address Details
    address VARCHAR(250),
    area VARCHAR(150),
    landmark VARCHAR(150),
    city VARCHAR(100),
    district VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    pincode VARCHAR(20),

    -- Legal / Tax Details
    gst_number VARCHAR(50),
    pan_number VARCHAR(20),
    tax_registration_type VARCHAR(100),
    business_registration_number VARCHAR(100),

    -- Manufacturing Details
    industry_type VARCHAR(100),
    manufacturing_capability TEXT,
    production_capacity NUMERIC(18,2),
    capacity_unit VARCHAR(50),

    -- Status
    status VARCHAR(30) NOT NULL DEFAULT 'draft',

    -- Audit
    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_by INTEGER,
    modified_date TIMESTAMP,

    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE t_brands (
    manufacturer_brand_id SERIAL PRIMARY KEY,

    manufacturer_id INTEGER NOT NULL,

    brand_code VARCHAR(50) UNIQUE NOT NULL,
    brand_name VARCHAR(150) NOT NULL,
    description TEXT,

    logo_path TEXT,
    website VARCHAR(255),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP,

    CONSTRAINT fk_manufacturer_brand_manufacturer
        FOREIGN KEY (manufacturer_id)
        REFERENCES t_manufacturers(manufacturer_id),

    CONSTRAINT uq_manufacturer_brand_name
        UNIQUE (manufacturer_id, brand_name)
);

CREATE TABLE t_manufacturer_documents (
    manufacturer_document_id SERIAL PRIMARY KEY,

    manufacturer_id INTEGER NOT NULL,

    document_type VARCHAR(100) NOT NULL,
    document_name VARCHAR(255),
    document_path TEXT,
    document_number VARCHAR(100),

    issue_date DATE,
    expiry_date DATE,

    verification_status VARCHAR(30) DEFAULT 'pending',

    verified_by INTEGER,
    verified_date TIMESTAMP,

    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP,

    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_manufacturer_document_manufacturer
        FOREIGN KEY (manufacturer_id)
        REFERENCES t_manufacturers(manufacturer_id)
);

INSERT INTO t_manufacturers (
    manufacturer_code,
    manufacturer_name,
    manufacturer_type,
    business_name,
    description,
    website,
    contact_person,
    contact_number,
    alternate_contact,
    email,
    address,
    area,
    landmark,
    city,
    district,
    state,
    country,
    pincode,
    gst_number,
    pan_number,
    tax_registration_type,
    business_registration_number,
    industry_type,
    manufacturing_capability,
    production_capacity,
    capacity_unit,
    status,
    created_by,
    created_date,
    is_deleted
)
VALUES
(
    'MFG-00001',
    'Britannia Industries Limited',
    'Food Manufacturer',
    'Britannia Industries',
    'Manufacturer of biscuits, dairy products and bakery products.',
    'https://www.britannia.co.in',
    'Rajesh Kumar',
    '9876543210',
    '9123456780',
    'rajesh@britannia.example.com',
    '123 Industrial Area',
    'Peenya',
    'Near Industrial Estate',
    'Bengaluru',
    'Bengaluru Urban',
    'Karnataka',
    'India',
    '560058',
    '29AAAAA0000A1Z5',
    'AAAAA0000A',
    'GST',
    'U12345KA1990PLC000001',
    'Food & FMCG',
    'Biscuits, Bakery, Dairy Products',
    50000,
    'KG/Month',
    'approved',
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    'MFG-00002',
    'PepsiCo India Holdings Pvt Ltd',
    'Food & Beverage Manufacturer',
    'PepsiCo India',
    'Manufacturer of snacks and beverages.',
    'https://www.pepsicoindia.co.in',
    'Arun Sharma',
    '9988776655',
    '9112233445',
    'arun@pepsico.example.com',
    '45 Industrial Estate',
    'Balanagar',
    'Near Main Road',
    'Hyderabad',
    'Hyderabad',
    'Telangana',
    'India',
    '500037',
    '36BBBBB0000B1Z6',
    'BBBBB0000B',
    'GST',
    'U67890TG2000PLC000002',
    'Food & Beverage',
    'Potato Chips, Snacks, Beverages',
    75000,
    'KG/Month',
    'approved',
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    'MFG-00003',
    'ABC Electronics Manufacturing Pvt Ltd',
    'Electronics Manufacturer',
    'ABC Electronics',
    'Manufacturer of consumer electronic products.',
    'https://www.abcelectronics.example.com',
    'Suresh Reddy',
    '9876501234',
    '9123405678',
    'suresh@abc.example.com',
    '78 Electronic City',
    'Electronic City Phase 1',
    'Near Tech Park',
    'Bengaluru',
    'Bengaluru Urban',
    'Karnataka',
    'India',
    '560100',
    '29CCCCC0000C1Z7',
    'CCCCC0000C',
    'GST',
    'U11223KA2010PLC000003',
    'Electronics',
    'Consumer Electronics, Accessories',
    25000,
    'UNITS/Month',
    'submitted',
    1,
    CURRENT_TIMESTAMP,
    FALSE
);

INSERT INTO t_manufacturer_documents (
    manufacturer_id,
    document_type,
    document_name,
    document_path,
    document_number,
    issue_date,
    expiry_date,
    verification_status,
    verified_by,
    verified_date,
    created_by,
    created_date,
    is_deleted
)
VALUES
(
    1,
    'GST Certificate',
    'Britannia GST Certificate',
    '/documents/manufacturers/1/gst_certificate.pdf',
    '29AAAAA0000A1Z5',
    '2025-01-10',
    NULL,
    'verified',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    1,
    'PAN Certificate',
    'Britannia PAN Certificate',
    '/documents/manufacturers/1/pan_certificate.pdf',
    'AAAAA0000A',
    NULL,
    NULL,
    'verified',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    1,
    'Manufacturing License',
    'Britannia Manufacturing License',
    '/documents/manufacturers/1/manufacturing_license.pdf',
    'LIC-MFG-10001',
    '2025-02-01',
    '2030-01-31',
    'verified',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    1,
    'Quality Certificate',
    'Britannia ISO Certificate',
    '/documents/manufacturers/1/iso_certificate.pdf',
    'ISO-9001-10001',
    '2025-03-01',
    '2028-02-29',
    'verified',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    2,
    'GST Certificate',
    'PepsiCo GST Certificate',
    '/documents/manufacturers/2/gst_certificate.pdf',
    '36BBBBB0000B1Z6',
    '2025-01-15',
    NULL,
    'verified',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    2,
    'Manufacturing License',
    'PepsiCo Manufacturing License',
    '/documents/manufacturers/2/manufacturing_license.pdf',
    'LIC-MFG-20001',
    '2025-04-01',
    '2030-03-31',
    'pending',
    NULL,
    NULL,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    3,
    'GST Certificate',
    'ABC Electronics GST Certificate',
    '/documents/manufacturers/3/gst_certificate.pdf',
    '29CCCCC0000C1Z7',
    '2026-01-01',
    NULL,
    'pending',
    NULL,
    NULL,
    1,
    CURRENT_TIMESTAMP,
    FALSE
);



INSERT INTO t_brands (
    manufacturer_id,
    brand_code,
    brand_name,
    description,
    logo_path,
    website,
    is_active,
    is_deleted,
    created_by,
    created_date
)
VALUES
(
    1,
    'BRD-BRI-001',
    'Good Day',
    'Britannia biscuit brand',
    '/uploads/brands/good-day.png',
    'https://www.britannia.co.in',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    1,
    'BRD-BRI-002',
    'Marie Gold',
    'Britannia biscuit brand',
    '/uploads/brands/marie-gold.png',
    'https://www.britannia.co.in',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    1,
    'BRD-BRI-003',
    'NutriChoice',
    'Health-focused biscuit brand',
    '/uploads/brands/nutrichoice.png',
    'https://www.britannia.co.in',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    2,
    'BRD-PEP-001',
    'Lay''s',
    'Potato chips and snacks brand',
    '/uploads/brands/lays.png',
    'https://www.pepsicoindia.co.in',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    2,
    'BRD-PEP-002',
    'Kurkure',
    'Indian snack brand',
    '/uploads/brands/kurkure.png',
    'https://www.pepsicoindia.co.in',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    3,
    'BRD-ABC-001',
    'ABC Smart',
    'Consumer electronics brand',
    '/uploads/brands/abc-smart.png',
    'https://www.example.com',
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
);


ALTER TABLE t_products
ADD COLUMN brand_id INTEGER;

ALTER TABLE t_products
ADD CONSTRAINT fk_product_brand
FOREIGN KEY (brand_id)
REFERENCES t_brands(manufacturer_brand_id);

CREATE TABLE t_manufacturer_types (
    manufacturer_type_id SERIAL PRIMARY KEY,

    manufacturer_type_code VARCHAR(50) UNIQUE NOT NULL,
    manufacturer_type_name VARCHAR(100) NOT NULL,
    manufacturer_type_description TEXT,

    display_order INTEGER,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP
);

INSERT INTO t_manufacturer_types (
    manufacturer_type_code,
    manufacturer_type_name,
    manufacturer_type_description,
    display_order,
    is_active,
    is_deleted,
    created_by,
    created_date
)
VALUES
(
    'FOOD',
    'Food Manufacturer',
    'Manufacturers involved in food and FMCG products.',
    1,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'BEVERAGE',
    'Beverage Manufacturer',
    'Manufacturers involved in beverages and related products.',
    2,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'ELECTRONICS',
    'Electronics Manufacturer',
    'Manufacturers of electronic and electrical products.',
    3,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'PHARMACEUTICAL',
    'Pharmaceutical Manufacturer',
    'Manufacturers of medicines and pharmaceutical products.',
    4,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'TEXTILE',
    'Textile Manufacturer',
    'Manufacturers of textile, garments and fabric products.',
    5,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'AUTOMOTIVE',
    'Automotive Manufacturer',
    'Manufacturers of automotive products and components.',
    6,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'CHEMICAL',
    'Chemical Manufacturer',
    'Manufacturers of chemical and industrial products.',
    7,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
),
(
    'OTHER',
    'Other',
    'Other types of manufacturers.',
    8,
    TRUE,
    FALSE,
    1,
    CURRENT_TIMESTAMP
);

select manufacturer_type_id,* from t_manufacturers


ALTER TABLE t_manufacturers
ADD CONSTRAINT fk_manufacturer_type
FOREIGN KEY (manufacturer_type_id)
REFERENCES t_manufacturer_types(manufacturer_type_id);

UPDATE t_manufacturers SET manufacturer_type_id = 3 WHERE manufacturer_id = 3


ALTER TABLE t_manufacturers
ADD COLUMN manufacturer_type_id INTEGER;


alter table t_manufacturers
drop column manufacturer_type


UPDATE t_manufacturers m
SET manufacturer_type_id = mt.manufacturer_type_id
FROM t_manufacturer_types mt
WHERE m.manufacturer_type = mt.manufacturer_type_name;


ALTER TABLE t_manufacturers
    ADD COLUMN tax_registration_type_id INTEGER,
    ADD COLUMN industry_type_id INTEGER,
    ADD COLUMN capacity_unit_id INTEGER;


ALTER TABLE t_manufacturers
    ADD CONSTRAINT fk_manufacturer_tax_registration
    FOREIGN KEY (tax_registration_type_id)
    REFERENCES t_tax_registration_types(tax_registration_type_id);

ALTER TABLE t_manufacturers
    ADD CONSTRAINT fk_manufacturer_industry
    FOREIGN KEY (industry_type_id)
    REFERENCES t_industry_types(industry_type_id);

ALTER TABLE t_manufacturers
    ADD CONSTRAINT fk_manufacturer_capacity_unit
    FOREIGN KEY (capacity_unit_id)
    REFERENCES t_capacity_units(capacity_unit_id);


ALTER TABLE t_manufacturers
DROP COLUMN tax_registration_type;

ALTER TABLE t_manufacturers
DROP COLUMN industry_type;

ALTER TABLE t_manufacturers
DROP COLUMN capacity_unit;

CREATE TABLE t_manufacturer_history (
    manufacturer_history_id SERIAL PRIMARY KEY,

    manufacturer_id INTEGER NOT NULL,

    request_status INTEGER,
    action VARCHAR(100) NOT NULL,
    remarks TEXT,

    action_by INTEGER,
    action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_manufacturer_history_manufacturer
        FOREIGN KEY (manufacturer_id)
        REFERENCES t_manufacturers(manufacturer_id),

    CONSTRAINT fk_manufacturer_history_status
        FOREIGN KEY (request_status)
        REFERENCES t_approval_status(approval_status_id)
);


INSERT INTO t_manufacturer_history (
    manufacturer_id,
    request_status,
    action,
    remarks,
    action_by,
    action_date,
    created_by,
    created_date,
    is_deleted
)
VALUES
(
    1,
    1,
    'REQUEST_SUBMITTED',
    'Manufacturer onboarding request submitted.',
    5,
    CURRENT_TIMESTAMP,
    5,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    1,
    2,
    'REQUEST_REVIEWED',
    'Manufacturer request is under admin review.',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
),
(
    1,
    3,
    'REQUEST_APPROVED',
    'Manufacturer onboarding request approved.',
    1,
    CURRENT_TIMESTAMP,
    1,
    CURRENT_TIMESTAMP,
    FALSE
);


alter table t_brands
add column category_id integer;

alter table t_brands
add column sub_category_id integer;

alter table t_brands
add constraint fk_category_id
foreign key (category_id)
references t_category(category_id);

alter table t_brands
add constraint fk_sub_category_id
foreign key (sub_category_id)
references t_category(category_id);


ALTER TABLE t_manufacturers
ADD COLUMN bank_name VARCHAR(300);

ALTER TABLE t_manufacturers
ADD COLUMN bank_branch VARCHAR(300);

ALTER TABLE t_manufacturers
ADD COLUMN account_number VARCHAR(300);

ALTER TABLE t_manufacturers
ADD COLUMN ifsc_code VARCHAR(50);

ALTER TABLE t_manufacturers
ADD COLUMN account_holder_name VARCHAR(300);