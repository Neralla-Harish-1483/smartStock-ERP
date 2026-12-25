CREATE TABLE IF NOT EXISTS t_store_customers (
    customer_id SERIAL PRIMARY KEY,
    mobile VARCHAR(20) NOT NULL UNIQUE,
    display_name VARCHAR(150),
    password_hash VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE t_store_customers
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

ALTER TABLE t_store_orders
    ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES t_store_customers(customer_id);

CREATE INDEX IF NOT EXISTS ix_t_store_orders_customer_store_date
    ON t_store_orders(customer_id, store_id, created_date);
ALTER TABLE t_store_orders
    ADD COLUMN IF NOT EXISTS paid_date TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS fulfillment_type VARCHAR(20) NOT NULL DEFAULT 'PICKUP',
    ADD COLUMN IF NOT EXISTS scheduled_for TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS delivery_address TEXT,
    ADD COLUMN IF NOT EXISTS delivery_provider VARCHAR(30),
    ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0;

UPDATE t_store_orders
    SET paid_date = created_date
    WHERE payment_status = 'PAID' AND paid_date IS NULL;
