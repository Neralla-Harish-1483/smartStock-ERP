ALTER TABLE t_products
    ADD COLUMN IF NOT EXISTS is_store_local BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS t_store_categories (
    store_category_id SERIAL PRIMARY KEY,
    store_id INTEGER NOT NULL REFERENCES t_stores(store_id),
    source_category_id INTEGER REFERENCES t_category(category_id),
    category_name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by INTEGER REFERENCES t_users(userid),
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    modified_by INTEGER REFERENCES t_users(userid),
    modified_date TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_store_source_category UNIQUE (store_id, source_category_id)
);

CREATE INDEX IF NOT EXISTS ix_t_store_categories_store
    ON t_store_categories(store_id);

CREATE TABLE IF NOT EXISTS t_store_product_details (
    store_product_detail_id SERIAL PRIMARY KEY,
    store_id INTEGER NOT NULL REFERENCES t_stores(store_id),
    product_id INTEGER NOT NULL REFERENCES t_products(product_id),
    store_category_id INTEGER REFERENCES t_store_categories(store_category_id),
    product_name VARCHAR(200) NOT NULL,
    barcode VARCHAR(100),
    description TEXT,
    unit VARCHAR(50),
    purchase_price NUMERIC(12, 2),
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    mrp NUMERIC(12, 2),
    gst_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    tax_inclusive BOOLEAN NOT NULL DEFAULT FALSE,
    available_online BOOLEAN NOT NULL DEFAULT TRUE,
    featured_product BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by INTEGER REFERENCES t_users(userid),
    created_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    modified_by INTEGER REFERENCES t_users(userid),
    modified_date TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_store_product_details UNIQUE (store_id, product_id)
);

CREATE INDEX IF NOT EXISTS ix_t_store_product_details_store
    ON t_store_product_details(store_id);
