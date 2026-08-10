CREATE TABLE t_suppliers (
    supplier_id SERIAL PRIMARY KEY,

    -- Basic Information
    supplier_code VARCHAR(50) UNIQUE NOT NULL,
    supplier_name VARCHAR(200) NOT NULL,
    supplier_type VARCHAR(50),
    business_name VARCHAR(200),
    description VARCHAR(500),

    -- Contact Information
    contact_person VARCHAR(150),
    contact_number VARCHAR(20),
    alternate_contact_number VARCHAR(20),
    email VARCHAR(150),
    website VARCHAR(200),

    -- Address
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    area VARCHAR(100),
    landmark VARCHAR(150),
    city VARCHAR(100),
    district VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(10),

    -- Tax / Legal
    gst_number VARCHAR(50),
    pan_number VARCHAR(20),
    tax_registration_type VARCHAR(50),

    -- Banking
    bank_name VARCHAR(150),
    account_number VARCHAR(50),
    ifsc_code VARCHAR(20),
    account_holder_name VARCHAR(150),
    branch_name VARCHAR(150),

    -- Business / Payment
    payment_terms VARCHAR(100),
    credit_limit NUMERIC(15,2),
    credit_days INTEGER,
    currency VARCHAR(10) DEFAULT 'INR',

    -- Supplier Performance
    lead_time INTEGER,
    minimum_order_value NUMERIC(15,2),
    minimum_order_quantity NUMERIC(15,2),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,

    -- Audit
    created_by INTEGER,
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    modified_by INTEGER,
    modified_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE t_supplier_products (
    supplier_product_id SERIAL PRIMARY KEY,

    supplier_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,

    supplier_product_code VARCHAR(100),
    supplier_product_name VARCHAR(200),

    purchase_price NUMERIC(12,2),
    minimum_order_quantity NUMERIC(12,2),
    maximum_order_quantity NUMERIC(12,2),

    lead_time_days INTEGER,

    unit VARCHAR(50),

    is_preferred_supplier BOOLEAN DEFAULT FALSE,

    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,

    remarks VARCHAR(500),

    created_by INTEGER,
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_supplier_products_supplier
        FOREIGN KEY (supplier_id)
        REFERENCES t_suppliers(supplier_id),

    CONSTRAINT fk_supplier_products_product
        FOREIGN KEY (product_id)
        REFERENCES t_products(product_id),

    CONSTRAINT uq_supplier_product
        UNIQUE (supplier_id, product_id)
);

CREATE TABLE t_warehouse_suppliers (
    warehouse_supplier_id SERIAL PRIMARY KEY,

    warehouse_id INTEGER NOT NULL,
    supplier_id INTEGER NOT NULL,

    is_preferred_supplier BOOLEAN DEFAULT FALSE,

    credit_limit NUMERIC(15,2),
    payment_terms VARCHAR(100),

    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,

    remarks VARCHAR(500),

    created_by INTEGER,
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,
    modified_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_warehouse_supplier_warehouse
        FOREIGN KEY (warehouse_id)
        REFERENCES t_warehouse(warehouse_id),

    CONSTRAINT fk_warehouse_supplier_supplier
        FOREIGN KEY (supplier_id)
        REFERENCES t_suppliers(supplier_id),

    CONSTRAINT uq_warehouse_supplier
        UNIQUE (warehouse_id, supplier_id)
);


-- ============================================
-- SUPPLIERS DUMMY DATA
-- ============================================

INSERT INTO t_suppliers (
    supplier_code, supplier_name, supplier_type, business_name, description,
    contact_person, contact_number, alternate_contact_number, email, website,
    address_line1, address_line2, area, landmark, city, district, state, country, pincode,
    gst_number, pan_number, tax_registration_type,
    bank_name, account_number, ifsc_code, account_holder_name, branch_name,
    payment_terms, credit_limit, credit_days, currency,
    lead_time, minimum_order_value, minimum_order_quantity,
    is_active, is_deleted,
    created_by, created_date, modified_by, modified_date
) VALUES
-- 1. Fresh Farms Pvt Ltd
(
    'SUP-001', 'Fresh Farms Pvt Ltd', 'Manufacturer', 'Fresh Farms Private Limited',
    'Leading supplier of fresh organic vegetables and fruits. Specializes in farm-to-table produce.',
    'Rajesh Kumar', '+91 98765 43210', '+91 98765 43211', 'rajesh@freshfarms.in', 'www.freshfarms.in',
    '123, Green Valley Road', 'Near City Market', 'Green Valley', 'Opposite City Hospital',
    'Mumbai', 'Mumbai City', 'Maharashtra', 'India', '400001',
    'GSTIN22AABCZ1234D1Z1', 'AABCZ1234D', 'Regular',
    'HDFC Bank', '9876543210', 'HDFC0001234', 'Fresh Farms Pvt Ltd', 'Andheri Branch',
    'Net 30', 500000.00, 30, 'INR',
    3, 10000.00, 100.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 2. Tech Distributors
(
    'SUP-002', 'Tech Distributors', 'Distributor', 'Tech Distributors India Pvt Ltd',
    'Distributor of electronics, gadgets, and consumer technology products.',
    'Priya Sharma', '+91 87654 32109', '+91 87654 32108', 'priya@techdist.in', 'www.techdist.in',
    '456, Electronic City', 'Phase 2', 'Electronic City', 'Near Tech Park',
    'Bangalore', 'Bangalore Urban', 'Karnataka', 'India', '560100',
    'GSTIN29AABCZ5678E1Z1', 'AABCZ5678E', 'Composite',
    'ICICI Bank', '8765432109', 'ICIC0005678', 'Tech Distributors India Pvt Ltd', 'Electronic City Branch',
    'Net 45', 1000000.00, 45, 'INR',
    7, 25000.00, 50.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 3. Fashion House
(
    'SUP-003', 'Fashion House', 'Manufacturer', 'Fashion House Lifestyle Pvt Ltd',
    'Premium fashion and apparel manufacturer. Specializes in ethnic and western wear.',
    'Amit Verma', '+91 76543 21098', '+91 76543 21097', 'amit@fashionhouse.in', 'www.fashionhouse.in',
    '789, Garment Park', 'Sector 5', 'Noida', 'Near Metro Station',
    'Noida', 'Gautam Buddha Nagar', 'Uttar Pradesh', 'India', '201301',
    'GSTIN09AABCZ9012F1Z1', 'AABCZ9012F', 'Regular',
    'Axis Bank', '7654321098', 'AXIS0009012', 'Fashion House Lifestyle Pvt Ltd', 'Sector 18 Branch',
    'Net 15', 300000.00, 15, 'INR',
    5, 15000.00, 25.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 4. HealthCare Pharma
(
    'SUP-004', 'HealthCare Pharma', 'Manufacturer', 'HealthCare Pharma Industries',
    'Pharmaceutical products manufacturer. Produces prescription and OTC medicines.',
    'Dr. Sunil Reddy', '+91 65432 10987', '+91 65432 10986', 'sunil@healthcarepharma.in', 'www.healthcarepharma.in',
    '321, Pharma City', 'Plot No 45', 'Hyderabad', 'Opposite Apollo Hospital',
    'Hyderabad', 'Hyderabad', 'Telangana', 'India', '500001',
    'GSTIN36AABCZ3456G1Z1', 'AABCZ3456G', 'Regular',
    'State Bank of India', '6543210987', 'SBIN0003456', 'HealthCare Pharma Industries', 'Banjara Hills Branch',
    'Net 60', 2000000.00, 60, 'INR',
    10, 50000.00, 200.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 5. SteelCraft Industries
(
    'SUP-005', 'SteelCraft Industries', 'Manufacturer', 'SteelCraft Manufacturing Pvt Ltd',
    'Industrial steel products and metal fabrication supplier.',
    'Mohan Singh', '+91 54321 09876', '+91 54321 09875', 'mohan@steelcraft.in', 'www.steelcraft.in',
    '567, Industrial Estate', 'Phase 3', 'Jamshedpur', 'Near Railway Station',
    'Jamshedpur', 'East Singhbhum', 'Jharkhand', 'India', '831001',
    'GSTIN20AABCZ7890H1Z1', 'AABCZ7890H', 'Composite',
    'Canara Bank', '5432109876', 'CANB0007890', 'SteelCraft Manufacturing Pvt Ltd', 'Bistupur Branch',
    'Net 30', 1500000.00, 30, 'INR',
    15, 100000.00, 500.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 6. EcoPack Solutions
(
    'SUP-006', 'EcoPack Solutions', 'Manufacturer', 'EcoPack Sustainable Solutions',
    'Eco-friendly packaging materials manufacturer. Biodegradable and sustainable products.',
    'Neha Patel', '+91 43210 98765', '+91 43210 98764', 'neha@ecopack.in', 'www.ecopack.in',
    '890, Green Industrial Park', 'Plot 12A', 'Ahmedabad', 'Near Eco Hub',
    'Ahmedabad', 'Ahmedabad', 'Gujarat', 'India', '380001',
    'GSTIN24AABCZ1234J1Z1', 'AABCZ1234J', 'Regular',
    'Kotak Mahindra Bank', '4321098765', 'KKBK0001234', 'EcoPack Sustainable Solutions', 'SG Highway Branch',
    'Net 45', 800000.00, 45, 'INR',
    6, 20000.00, 150.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 7. AutoSpare Hub
(
    'SUP-007', 'AutoSpare Hub', 'Distributor', 'AutoSpare Hub India Pvt Ltd',
    'Automobile spare parts and accessories distributor.',
    'Vikram Singh', '+91 32109 87654', '+91 32109 87653', 'vikram@autospare.in', 'www.autospare.in',
    '234, Auto Zone', 'Sector 2', 'Gurugram', 'Near Hyundai Showroom',
    'Gurugram', 'Gurugram', 'Haryana', 'India', '122001',
    'GSTIN06AABCZ5678K1Z1', 'AABCZ5678K', 'Regular',
    'Yes Bank', '3210987654', 'YESB0005678', 'AutoSpare Hub India Pvt Ltd', 'Sohna Road Branch',
    'Net 30', 600000.00, 30, 'INR',
    4, 15000.00, 50.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 8. Dairy Fresh Products
(
    'SUP-008', 'Dairy Fresh Products', 'Manufacturer', 'Dairy Fresh Products Limited',
    'Dairy products manufacturer. Milk, cheese, butter, and other dairy items.',
    'Ramesh Gupta', '+91 21098 76543', '+91 21098 76542', 'ramesh@dairyfresh.in', 'www.dairyfresh.in',
    '456, Dairy Farm Road', 'Village Khatauli', 'Meerut', 'Near Milk Colony',
    'Meerut', 'Meerut', 'Uttar Pradesh', 'India', '250001',
    'GSTIN09AABCZ9012L1Z1', 'AABCZ9012L', 'Regular',
    'Punjab National Bank', '2109876543', 'PNB0009012', 'Dairy Fresh Products Limited', 'Sadar Bazar Branch',
    'Net 15', 400000.00, 15, 'INR',
    2, 5000.00, 100.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 9. PrintMaster Solutions
(
    'SUP-009', 'PrintMaster Solutions', 'Service Provider', 'PrintMaster Solutions Pvt Ltd',
    'Printing and packaging solutions provider.',
    'Anjali Sharma', '+91 10987 65432', '+91 10987 65431', 'anjali@printmaster.in', 'www.printmaster.in',
    '678, Printing Press Road', 'Near Post Office', 'Delhi', 'Opposite Metro Station',
    'Delhi', 'Central Delhi', 'Delhi', 'India', '110001',
    'GSTIN07AABCZ3456M1Z1', 'AABCZ3456M', 'Regular',
    'IDBI Bank', '1098765432', 'IBKL0003456', 'PrintMaster Solutions Pvt Ltd', 'Connaught Place Branch',
    'Net 30', 250000.00, 30, 'INR',
    3, 10000.00, 50.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 10. Organic Harvest
(
    'SUP-010', 'Organic Harvest', 'Manufacturer', 'Organic Harvest Private Limited',
    'Organic food and beverage products manufacturer.',
    'Dr. Kavita Reddy', '+91 09876 54321', '+91 09876 54320', 'kavita@organicharvest.in', 'www.organicharvest.in',
    '890, Organic Valley', 'Plot 7B', 'Coimbatore', 'Near Organic Market',
    'Coimbatore', 'Coimbatore', 'Tamil Nadu', 'India', '641001',
    'GSTIN33AABCZ7890N1Z1', 'AABCZ7890N', 'Regular',
    'Indian Bank', '0987654321', 'IDIB0007890', 'Organic Harvest Private Limited', 'Race Course Branch',
    'Net 30', 750000.00, 30, 'INR',
    5, 25000.00, 200.00,
    TRUE, FALSE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
),
-- 11. Inactive Supplier (for testing)
(
    'SUP-011', 'Old Supplier', 'Distributor', 'Old Supplier Company',
    'This is an inactive supplier for testing purposes.',
    'Test Person', '+91 98765 00000', '+91 98765 00001', 'test@oldsupplier.in', 'www.oldsupplier.in',
    '123, Test Road', 'Test Area', 'Test City', 'Near Test Landmark',
    'Test City', 'Test District', 'Test State', 'India', '123456',
    'GSTIN22AABCZ0000P1Z1', 'AABCZ0000P', 'Regular',
    'Test Bank', '0000000000', 'TEST0000000', 'Old Supplier Company', 'Test Branch',
    'Net 30', 100000.00, 30, 'INR',
    10, 5000.00, 50.00,
    FALSE, TRUE,
    1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
);

-- ============================================
-- WAREHOUSE SUPPLIERS DUMMY DATA
-- ============================================

INSERT INTO t_warehouse_suppliers (
    warehouse_id, supplier_id,
    is_preferred_supplier,
    credit_limit, payment_terms,
    is_active, is_deleted,
    remarks,
    created_by, created_date, modified_by, modified_date
) VALUES
-- Warehouse 1 (Mumbai) - All Suppliers
(1, 1, TRUE, 500000.00, 'Net 30', TRUE, FALSE, 'Preferred supplier for fresh produce', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(1, 2, TRUE, 1000000.00, 'Net 45', TRUE, FALSE, 'Electronics distributor', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(1, 3, FALSE, 300000.00, 'Net 15', TRUE, FALSE, 'Fashion supplier for Mumbai warehouse', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(1, 4, FALSE, 2000000.00, 'Net 60', TRUE, FALSE, 'Pharmaceutical supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(1, 6, TRUE, 800000.00, 'Net 45', TRUE, FALSE, 'Eco-packaging partner', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(1, 8, TRUE, 400000.00, 'Net 15', TRUE, FALSE, 'Dairy products supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),

-- Warehouse 2 (Bangalore) - Selected Suppliers
(2, 2, TRUE, 1000000.00, 'Net 45', TRUE, FALSE, 'Primary electronics supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(2, 5, TRUE, 1500000.00, 'Net 30', TRUE, FALSE, 'Industrial steel supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(2, 7, TRUE, 600000.00, 'Net 30', TRUE, FALSE, 'Auto parts supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(2, 9, FALSE, 250000.00, 'Net 30', TRUE, FALSE, 'Printing services', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),

-- Warehouse 3 (Delhi) - Selected Suppliers
(3, 3, TRUE, 300000.00, 'Net 15', TRUE, FALSE, 'Fashion supplier for Delhi', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(3, 4, TRUE, 2000000.00, 'Net 60', TRUE, FALSE, 'Pharma supplier for North India', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(3, 7, FALSE, 600000.00, 'Net 30', TRUE, FALSE, 'Auto parts for Delhi', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(3, 9, TRUE, 250000.00, 'Net 30', TRUE, FALSE, 'Printing partner for Delhi', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),

-- Warehouse 4 (Chennai) - Selected Suppliers
(4, 1, TRUE, 500000.00, 'Net 30', TRUE, FALSE, 'Fresh produce for South India', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(4, 5, FALSE, 1500000.00, 'Net 30', TRUE, FALSE, 'Steel products for South', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(4, 10, TRUE, 750000.00, 'Net 30', TRUE, FALSE, 'Organic food supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),

-- Warehouse 5 (Kolkata) - Selected Suppliers
(5, 5, TRUE, 1500000.00, 'Net 30', TRUE, FALSE, 'Steel supplier for East India', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(5, 8, FALSE, 400000.00, 'Net 15', TRUE, FALSE, 'Dairy for East region', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),
(5, 9, TRUE, 250000.00, 'Net 30', TRUE, FALSE, 'Printing for East India', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP),

-- Inactive warehouse-supplier relationships
(1, 11, FALSE, 100000.00, 'Net 30', FALSE, TRUE, 'Inactive supplier', 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP);