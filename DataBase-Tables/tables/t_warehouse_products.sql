CREATE TABLE t_warehouse_products (
    warehouse_product_id SERIAL PRIMARY KEY,

    warehouse_id INTEGER NOT NULL,

    product_id INTEGER NOT NULL,

    stock_quantity NUMERIC(12,3) DEFAULT 0,

    reserved_quantity NUMERIC(12,3) DEFAULT 0,

    available_quantity NUMERIC(12,3) DEFAULT 0,

    minimum_stock NUMERIC(12,3) DEFAULT 0,

    maximum_stock NUMERIC(12,3),

    reorder_level NUMERIC(12,3) DEFAULT 0,

    reorder_quantity NUMERIC(12,3),

    location VARCHAR(100),

    is_active BOOLEAN DEFAULT TRUE,

    created_by INTEGER,

    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER,

    modified_date TIMESTAMP,

    is_deleted BOOLEAN DEFAULT FALSE,

    CONSTRAINT uq_warehouse_product
        UNIQUE (warehouse_id, product_id)
);

INSERT INTO t_warehouse_products (
    warehouse_id,
    product_id,
    stock_quantity,
    reserved_quantity,
    available_quantity,
    minimum_stock,
    maximum_stock,
    reorder_level,
    reorder_quantity,
    location,
    is_active,
    created_by
)
VALUES
(
    1,
    1,
    500,
    50,
    450,
    100,
    1000,
    150,
    300,
    'Rack A-01',
    TRUE,
    1
),
(
    1,
    2,
    300,
    20,
    280,
    50,
    500,
    100,
    200,
    'Rack A-02',
    TRUE,
    1
),
(
    1,
    3,
    1000,
    100,
    900,
    200,
    2000,
    300,
    500,
    'Rack B-01',
    TRUE,
    1
),
(
    2,
    1,
    150,
    10,
    140,
    50,
    500,
    100,
    200,
    'Rack C-01',
    TRUE,
    2
);