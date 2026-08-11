CREATE TABLE t_product_requests (
    product_request_id SERIAL PRIMARY KEY,

    request_number VARCHAR(50) NOT NULL UNIQUE,

    request_type VARCHAR(30) NOT NULL,
    -- SUPPLIER / STORE / WAREHOUSE

    warehouse_id INTEGER NOT NULL,

    store_id INTEGER NULL,

    supplier_id INTEGER NULL,

    requested_by INTEGER NOT NULL,

    -- Requested product list
    products JSONB NOT NULL,

    request_reason TEXT NULL,

    request_status INTEGER NULL,

    admin_remarks TEXT NULL,

    approved_by INTEGER NULL,

    approved_date TIMESTAMP NULL,

    created_by INTEGER NULL,

    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    modified_by INTEGER NULL,

    modified_date TIMESTAMP NULL,

    is_deleted BOOLEAN DEFAULT FALSE
);

INSERT INTO t_product_requests (
    request_number,
    request_type,
    warehouse_id,
    store_id,
    supplier_id,
    requested_by,
    products,
    request_reason,
    request_status,
    admin_remarks,
    created_by,
    created_date,
    is_deleted
)
VALUES (
    'PRQ-2026-00001',
    'SUPPLIER',
    1,
    NULL,
    5,
    12,
    '[
        {
            "product_id": 1,
            "product_name": "Organic Carrot",
            "product_code": "PRD-001",
            "sku": "CAR-001",
            "requested_quantity": 100,
            "unit": "kg",
            "remarks": "Fresh stock required"
        },
        {
            "product_id": 2,
            "product_name": "Organic Apple",
            "product_code": "PRD-002",
            "sku": "APP-001",
            "requested_quantity": 50,
            "unit": "kg",
            "remarks": ""
        },
        {
            "product_id": 3,
            "product_name": "Basmati Rice",
            "product_code": "PRD-003",
            "sku": "RICE-001",
            "requested_quantity": 20,
            "unit": "packet",
            "remarks": "5kg packets"
        }
    ]'::jsonb,
    'Additional stock required',
    2,
    NULL,
    12,
    CURRENT_TIMESTAMP,
    FALSE
);

INSERT INTO t_product_requests (
    request_number,
    request_type,
    warehouse_id,
    store_id,
    supplier_id,
    requested_by,
    products,
    request_reason,
    request_status,
    created_by
)
VALUES (
    'PRQ-2026-00002',
    'STORE',
    1,
    3,
    NULL,
    15,
    '[
        {
            "product_id": 1,
            "product_name": "Organic Carrot",
            "product_code": "PRD-001",
            "sku": "CAR-001",
            "requested_quantity": 50,
            "unit": "kg",
            "remarks": ""
        },
        {
            "product_id": 4,
            "product_name": "Milk",
            "product_code": "PRD-004",
            "sku": "MILK-001",
            "requested_quantity": 100,
            "unit": "liter",
            "remarks": "Daily requirement"
        }
    ]'::jsonb,
    'Store stock replenishment',
    1,
    15
);


