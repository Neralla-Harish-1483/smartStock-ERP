CREATE TABLE IF NOT EXISTS t_store_customers (
    customer_id SERIAL PRIMARY KEY,
    mobile VARCHAR(20) NOT NULL UNIQUE,
    display_name VARCHAR(150),
    password_hash VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_t_store_customers_mobile
    ON t_store_customers(mobile);
