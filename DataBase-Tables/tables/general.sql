CREATE TABLE t_countries (
    country_id SERIAL PRIMARY KEY,

    country_name VARCHAR(100) NOT NULL UNIQUE,

    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

INSERT INTO t_countries (country_name)
VALUES
('India'),
('United States'),
('United Kingdom'),
('United Arab Emirates'),
('Singapore'),
('Malaysia'),
('Australia'),
('Canada'),
('Germany'),
('Japan');

INSERT INTO t_states (
    country_id,
    state_name
)
VALUES
(1, 'Andhra Pradesh'),
(1, 'Telangana'),
(1, 'Tamil Nadu'),
(1, 'Karnataka'),
(1, 'Kerala'),
(1, 'Maharashtra'),
(1, 'Gujarat'),
(1, 'Rajasthan'),
(1, 'Delhi'),
(1, 'West Bengal');


CREATE TABLE t_tax_registration_types (
    tax_registration_type_id SERIAL PRIMARY KEY,
    tax_registration_code VARCHAR(50) UNIQUE NOT NULL,
    tax_registration_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

);

INSERT INTO t_tax_registration_types
(
    tax_registration_code,
    tax_registration_name,
    description
)
VALUES
(
    'GST_REGISTERED',
    'GST Registered',
    'Business registered under GST'
),
(
    'GST_COMPOSITION',
    'GST Composition Scheme',
    'Business registered under GST composition scheme'
),
(
    'GST_UNREGISTERED',
    'GST Unregistered',
    'Business not registered under GST'
),
(
    'SEZ_UNIT',
    'SEZ Unit',
    'Business operating as a Special Economic Zone unit'
),
(
    'EXPORT_ORIENTED',
    'Export Oriented Unit',
    'Business primarily engaged in exports'
),
(
    'EXEMPTED',
    'Tax Exempted',
    'Business or entity exempt from applicable tax'
),
(
    'OTHER',
    'Other',
    'Other tax registration type'
);


CREATE TABLE t_industry_types (
    industry_type_id SERIAL PRIMARY KEY,
    industry_code VARCHAR(50) UNIQUE NOT NULL,
    industry_name VARCHAR(100) NOT NULL,
    description TEXT,

    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
);


INSERT INTO t_industry_types
(
    industry_code,
    industry_name,
    description
)
VALUES
('MANUFACTURING', 'Manufacturing', 'General manufacturing industry'),
('AUTOMOTIVE', 'Automotive', 'Automobile and automotive components'),
('ELECTRICAL', 'Electrical', 'Electrical equipment and components'),
('ELECTRONICS', 'Electronics', 'Electronic equipment and components'),
('ENERGY', 'Energy', 'Energy generation and related equipment'),
('TELECOMMUNICATION', 'Telecommunication', 'Telecommunication equipment and services'),
('MECHANICAL', 'Mechanical', 'Mechanical equipment and components'),
('ENGINEERING', 'Engineering', 'Engineering products and services'),
('CHEMICAL', 'Chemical', 'Chemical products and manufacturing'),
('PHARMACEUTICAL', 'Pharmaceutical', 'Pharmaceutical products'),
('FOOD_BEVERAGE', 'Food & Beverage', 'Food and beverage manufacturing'),
('TEXTILE', 'Textile', 'Textile and garment manufacturing'),
('PLASTIC', 'Plastic', 'Plastic products and manufacturing'),
('RUBBER', 'Rubber', 'Rubber products and manufacturing'),
('METAL', 'Metal', 'Metal products and processing'),
('CONSTRUCTION', 'Construction', 'Construction and infrastructure'),
('AGRICULTURE', 'Agriculture', 'Agricultural products and equipment'),
('MEDICAL_EQUIPMENT', 'Medical Equipment', 'Medical and healthcare equipment'),
('CONSUMER_GOODS', 'Consumer Goods', 'Consumer products'),
('PACKAGING', 'Packaging', 'Packaging products'),
('SOLAR', 'Solar', 'Solar energy products and equipment'),
('RENEWABLE_ENERGY', 'Renewable Energy', 'Renewable energy products'),
('OIL_GAS', 'Oil & Gas', 'Oil and gas industry'),
('AEROSPACE', 'Aerospace', 'Aerospace products and equipment'),
('DEFENCE', 'Defence', 'Defence equipment and products'),
('OTHER', 'Other', 'Other industry type');


CREATE TABLE t_capacity_units (
    capacity_unit_id SERIAL PRIMARY KEY,
    capacity_unit_code VARCHAR(50) UNIQUE NOT NULL,
    capacity_unit_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
);


INSERT INTO t_capacity_units
(
    capacity_unit_code,
    capacity_unit_name,
    description
)
VALUES
('PCS', 'Pieces', 'Capacity measured in pieces'),
('UNIT', 'Units', 'Capacity measured in units'),
('NOS', 'Numbers', 'Capacity measured in numbers'),
('SETS', 'Sets', 'Capacity measured in sets'),
('BOXES', 'Boxes', 'Capacity measured in boxes'),
('PACKS', 'Packs', 'Capacity measured in packs'),
('KG', 'Kilograms', 'Capacity measured in kilograms'),
('TON', 'Tons', 'Capacity measured in tons'),
('LITER', 'Liters', 'Capacity measured in liters'),
('M3', 'Cubic Meter', 'Capacity measured in cubic meters'),
('METER', 'Meters', 'Capacity measured in meters'),
('SQ_M', 'Square Meter', 'Capacity measured in square meters');