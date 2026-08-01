-- =============================================
-- 1. DROP EXISTING TABLES (if they exist)
-- =============================================
DROP TABLE IF EXISTS t_category_tags CASCADE;
DROP TABLE IF EXISTS t_tags CASCADE;
DROP TABLE IF EXISTS t_category CASCADE;

-- =============================================
-- 2. CREATE CATEGORY TABLE
-- =============================================
CREATE TABLE t_category (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(255) NOT NULL UNIQUE,
    category_type VARCHAR(100) NOT NULL DEFAULT 'General',
    category_code VARCHAR(50) UNIQUE,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    description TEXT,
    image_url VARCHAR(500),
    default_unit VARCHAR(50) DEFAULT 'Pieces',
    low_stock_alert INTEGER DEFAULT 0,
    reorder_level INTEGER DEFAULT 0,
    is_barcode_required BOOLEAN DEFAULT FALSE,
    is_batch_required BOOLEAN DEFAULT FALSE,
    is_expiry_required BOOLEAN DEFAULT FALSE,
    is_manufacturing_required BOOLEAN DEFAULT FALSE,
    is_stock_tracking_enabled BOOLEAN DEFAULT TRUE,
    is_gst_applicable BOOLEAN DEFAULT FALSE,
    gst_percentage DECIMAL(5,2) DEFAULT 0.00,
    hsn_code VARCHAR(20),
    is_marketplace_visible BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    is_discount_allowed BOOLEAN DEFAULT TRUE,
    is_return_allowed BOOLEAN DEFAULT TRUE,
    sort_priority INTEGER DEFAULT 0,
    remarks TEXT,
    parent_category_id INTEGER REFERENCES t_category(category_id) ON DELETE SET NULL,
    created_by INTEGER,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_by INTEGER,
    modified_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 3. CREATE TAGS TABLE
-- =============================================
CREATE TABLE t_tags (
    tag_id SERIAL PRIMARY KEY,
    tag_name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 4. CREATE JUNCTION TABLE (Many-to-Many)
-- =============================================
CREATE TABLE t_category_tags (
    category_id INTEGER REFERENCES t_category(category_id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES t_tags(tag_id) ON DELETE CASCADE,
    PRIMARY KEY (category_id, tag_id)
);

-- =============================================
-- 5. CREATE INDEXES FOR PERFORMANCE
-- =============================================
CREATE INDEX idx_category_name ON t_category(category_name);
CREATE INDEX idx_category_type ON t_category(category_type);
CREATE INDEX idx_category_parent ON t_category(parent_category_id);
CREATE INDEX idx_category_status ON t_category(is_active);
CREATE INDEX idx_category_display_order ON t_category(display_order);

-- =============================================
-- 6. INSERT SAMPLE CATEGORIES (First 10)
-- =============================================
INSERT INTO t_category (
    category_name, category_type, category_code, display_order, is_active,
    description, default_unit, low_stock_alert, reorder_level,
    is_gst_applicable, gst_percentage, is_marketplace_visible, 
    created_by, created_date
) VALUES 
    ('Vegetables', 'Perishable', 'CAT-001', 1, true, 'Fresh Vegetables', 'Kilogram', 10, 20, false, 0, true, 1, CURRENT_TIMESTAMP),
    ('Fruits', 'Perishable', 'CAT-002', 2, true, 'Fresh Fruits', 'Kilogram', 10, 20, false, 0, true, 1, CURRENT_TIMESTAMP),
    ('Dairy', 'Perishable', 'CAT-003', 3, true, 'Milk Products', 'Liter', 5, 15, true, 18, true, 1, CURRENT_TIMESTAMP),
    ('Beverages', 'Consumable', 'CAT-004', 4, true, 'Cold Drinks & Juices', 'Liter', 20, 30, true, 12, true, 1, CURRENT_TIMESTAMP),
    ('Snacks', 'Consumable', 'CAT-005', 5, true, 'Chips & Biscuits', 'Pack', 15, 25, true, 5, true, 1, CURRENT_TIMESTAMP),
    ('Stationery', 'Finished Goods', 'CAT-006', 6, true, 'Office Stationery', 'Pieces', 30, 50, false, 0, true, 1, CURRENT_TIMESTAMP),
    ('Books', 'Finished Goods', 'CAT-007', 7, true, 'Educational Books', 'Pieces', 20, 40, true, 5, true, 1, CURRENT_TIMESTAMP),
    ('Electronics', 'Finished Goods', 'CAT-008', 8, true, 'Electronic Items', 'Pieces', 5, 10, true, 18, true, 1, CURRENT_TIMESTAMP),
    ('Personal Care', 'Consumable', 'CAT-009', 9, true, 'Cosmetics & Personal Care', 'Pieces', 10, 20, true, 18, true, 1, CURRENT_TIMESTAMP),
    ('Cleaning', 'Consumable', 'CAT-010', 10, true, 'Cleaning Products', 'Liter', 8, 15, true, 18, true, 1, CURRENT_TIMESTAMP);

-- =============================================
-- 7. INSERT SAMPLE TAGS (12 suggestions)
-- =============================================
INSERT INTO t_tags (tag_name) VALUES 
    ('organic'), ('fresh'), ('premium'), ('bulk'), ('local'),
    ('imported'), ('seasonal'), ('best-seller'), ('new-arrival'),
    ('eco-friendly'), ('handmade'), ('authentic')
ON CONFLICT (tag_name) DO NOTHING;

-- =============================================
-- 8. VERIFY (Optional - uncomment to run)
-- =============================================
-- SELECT COUNT(*) AS total_categories FROM t_category;
-- SELECT COUNT(*) AS total_tags FROM t_tags;

-- Create units table
CREATE TABLE IF NOT EXISTS t_units (
    unit_id SERIAL PRIMARY KEY,
    unit_name VARCHAR(50) NOT NULL UNIQUE,
    abbreviation VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default units
INSERT INTO t_units (unit_name, abbreviation) VALUES
    ('Pieces', 'pcs'), ('Kilogram', 'kg'), ('Gram', 'g'),
    ('Liter', 'L'), ('Milliliter', 'ml'), ('Box', 'box'),
    ('Pack', 'pck'), ('Dozen', 'dz'), ('Meter', 'm'),
    ('Centimeter', 'cm'), ('Inch', 'in'), ('Feet', 'ft')
ON CONFLICT (unit_name) DO NOTHING;