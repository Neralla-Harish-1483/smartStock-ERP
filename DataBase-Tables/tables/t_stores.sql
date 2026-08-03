CREATE TABLE t_stores
(
    store_id SERIAL PRIMARY KEY,

    store_name VARCHAR(150) NOT NULL,
    store_code VARCHAR(50) UNIQUE NOT NULL,
    store_type VARCHAR(50),
    description VARCHAR(150),

    warehouse_id INT,
    store_manager_id INT,

    contact_person VARCHAR(100),
    contact_number VARCHAR(20),
    email VARCHAR(150),

    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),

    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(10),

    is_active BOOLEAN DEFAULT TRUE,

    opening_date DATE,
    operating_hours VARCHAR(100),

    created_by INT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INT,
    modified_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    is_deleted BOOLEAN DEFAULT FALSE,

    CONSTRAINT fk_store_warehouse
        FOREIGN KEY (warehouse_id)
        REFERENCES t_warehouse(warehouse_id),

    CONSTRAINT fk_store_manager
        FOREIGN KEY (store_manager_id)
        REFERENCES t_users(userid)
);


INSERT INTO t_stores
(
    store_name,
    store_code,
    store_type,
    description,
    warehouse_id,
    store_manager_id,
    contact_person,
    contact_number,
    email,
    address_line1,
    city,
    state,
    country,
    pincode,
    is_active,
    opening_date,
    operating_hours,
    created_by
)
VALUES
(
    'Proddatur Main Store',
    'STR-001',
    'Retail Store',
    'Main Store',
    8,              -- Existing warehouse_id
    4,              -- Existing userid from t_users
    'Harish',
    '9876543210',
    'store1@smartstock.com',
    'Market Road',
    'Proddatur',
    'Andhra Pradesh',
    'India',
    '516360',
    TRUE,
    CURRENT_DATE,
    '09:00 AM - 09:00 PM',
    2
);