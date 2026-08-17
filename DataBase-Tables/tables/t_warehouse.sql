CREATE TABLE t_warehouse
(
    warehouse_id            SERIAL PRIMARY KEY,

    warehouse_name          VARCHAR(150) NOT NULL,
    warehouse_code          VARCHAR(50) UNIQUE NOT NULL,
    warehouse_type          VARCHAR(50),

    description             TEXT,

    contact_person          VARCHAR(100),
    contact_number          VARCHAR(20),
    email                   VARCHAR(150),

    address_line1           VARCHAR(255),
    address_line2           VARCHAR(255),

    city                    VARCHAR(100) NOT NULL,
    state                   VARCHAR(100) NOT NULL,
    country                 VARCHAR(100) DEFAULT 'India',
    pincode                 VARCHAR(10),

    latitude                DECIMAL(10,7),
    longitude               DECIMAL(10,7),

    total_area_sqft         DECIMAL(12,2),
    storage_capacity        DECIMAL(12,2),
    storage_unit            VARCHAR(30),

    number_of_racks         INTEGER DEFAULT 0,
    number_of_sections      INTEGER DEFAULT 0,

    temperature_control     BOOLEAN DEFAULT FALSE,
    cold_storage_available  BOOLEAN DEFAULT FALSE,
    security_available      BOOLEAN DEFAULT FALSE,

    warehouse_manager_id    INTEGER,

    opening_date            DATE,
    operating_hours         VARCHAR(100),

    is_active               BOOLEAN DEFAULT TRUE,

    created_by              INTEGER,
    created_date            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by             INTEGER,
    modified_date           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_warehouse_manager
        FOREIGN KEY (warehouse_manager_id)
        REFERENCES t_users(userid)
);


-- Dummy Data
INSERT INTO t_warehouse
(
    warehouse_name,
    warehouse_code,
    warehouse_type,
    description,
    contact_person,
    contact_number,
    email,
    address_line1,
    address_line2,
    city,
    state,
    country,
    pincode,
    latitude,
    longitude,
    total_area_sqft,
    storage_capacity,
    storage_unit,
    number_of_racks,
    number_of_sections,
    temperature_control,
    cold_storage_available,
    security_available,
    warehouse_manager_id,
    opening_date,
    operating_hours,
    is_active,
    created_by
)
VALUES
(
    'Bangalore Central Warehouse',
    'WH001',
    'Main Warehouse',
    'Primary warehouse for South India operations.',
    'Ramesh Kumar',
    '9876543210',
    'warehouse1@smartstock.com',
    'Industrial Area',
    'Phase 1',
    'Bangalore',
    'Karnataka',
    'India',
    '560001',
    12.971599,
    77.594566,
    50000,
    100000,
    'Boxes',
    120,
    15,
    TRUE,
    TRUE,
    TRUE,
    1,
    '2024-01-01',
    '09:00 AM - 06:00 PM',
    TRUE,
    1
),

(
    'Hyderabad Warehouse',
    'WH002',
    'Distribution Center',
    'Warehouse for Telangana distribution.',
    'Suresh Reddy',
    '9988776655',
    'warehouse2@smartstock.com',
    'Madhapur',
    '',
    'Hyderabad',
    'Telangana',
    'India',
    '500081',
    17.385044,
    78.486671,
    35000,
    70000,
    'Pallets',
    90,
    10,
    FALSE,
    FALSE,
    TRUE,
    2,
    '2024-03-15',
    '08:00 AM - 08:00 PM',
    TRUE,
    1
);

CREATE TABLE t_warehouse_types (
    warehouse_type_id SERIAL PRIMARY KEY,
    warehouse_description VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

INSERT INTO t_warehouse_types 
(warehouse_description)
VALUES
('Cold Storage'),
('General Storage'),
('Distribution Center'),
('Raw Material Warehouse'),
('Finished Goods Warehouse');


alter table t_warehouse
add column request_status integer;

alter table t_warehouse
add constraint fk_request_status
foreign key (request_status)
references t_approval_status(approval_status_id);