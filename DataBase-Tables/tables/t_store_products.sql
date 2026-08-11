CREATE TABLE t_store_products (
    store_product_id SERIAL PRIMARY KEY,

    store_id INTEGER NOT NULL,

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

    CONSTRAINT uq_store_product
        UNIQUE (store_id, product_id)
);


INSERT INTO t_store_products (
    store_id,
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
    100,
    10,
    90,
    20,
    200,
    40,
    100,
    'Shelf A-01',
    TRUE,
    5
),
(
    1,
    2,
    75,
    5,
    70,
    15,
    150,
    30,
    75,
    'Shelf A-02',
    TRUE,
    5
),
(
    1,
    4,
    200,
    25,
    175,
    50,
    400,
    100,
    200,
    'Cold Storage-01',
    TRUE,
    5
),
(
    2,
    1,
    50,
    5,
    45,
    10,
    100,
    20,
    50,
    'Shelf B-01',
    TRUE,
    6
);