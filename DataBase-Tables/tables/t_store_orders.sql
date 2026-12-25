CREATE TABLE t_store_orders (
    order_id SERIAL PRIMARY KEY,
    order_number VARCHAR(60) NOT NULL UNIQUE,
    store_id INTEGER NOT NULL REFERENCES t_stores(store_id),
    customer_id INTEGER REFERENCES t_store_customers(customer_id),
    order_source VARCHAR(20) NOT NULL,
    customer_name VARCHAR(150) NOT NULL,
    customer_mobile VARCHAR(20),
    customer_email VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'NEW',
    payment_method VARCHAR(30) NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
    paid_date TIMESTAMP WITH TIME ZONE,
    fulfillment_type VARCHAR(20) NOT NULL DEFAULT 'PICKUP',
    scheduled_for TIMESTAMP WITH TIME ZONE,
    delivery_address TEXT,
    delivery_provider VARCHAR(30),
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    subtotal NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL,
    created_by INTEGER REFERENCES t_users(userid),
    created_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX ix_t_store_orders_store_date
    ON t_store_orders(store_id, created_date);

CREATE TABLE t_store_order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES t_store_orders(order_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES t_products(product_id),
    product_name VARCHAR(200) NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL,
    gst_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    line_total NUMERIC(12, 2) NOT NULL
);

CREATE INDEX ix_t_store_order_items_order
    ON t_store_order_items(order_id);
