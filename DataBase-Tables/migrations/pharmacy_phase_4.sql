BEGIN;

SET LOCAL search_path = smartstock;

CREATE TABLE IF NOT EXISTS t_pharmacy_reviewers (
    user_id INTEGER NOT NULL,
    registration VARCHAR(100) NOT NULL,
    valid_until DATE NOT NULL,
    active BOOLEAN NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, user_id),
    FOREIGN KEY(user_id) REFERENCES t_users (userid),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_reviewers_store_id ON t_pharmacy_reviewers (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_tickets (
    request_key VARCHAR(64) NOT NULL,
    customer_id INTEGER,
    name VARCHAR(150) NOT NULL,
    mobile VARCHAR(20),
    address VARCHAR(500),
    channel VARCHAR(16) NOT NULL,
    status VARCHAR(20) NOT NULL,
    lines JSON NOT NULL,
    fee NUMERIC(12, 2) NOT NULL,
    image BYTEA,
    mime VARCHAR(16),
    reviewer_id INTEGER,
    review_note VARCHAR(300),
    valid_until DATE,
    order_id INTEGER,
    invoice JSON,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, request_key),
    FOREIGN KEY(customer_id) REFERENCES t_store_customers (customer_id),
    UNIQUE (order_id),
    FOREIGN KEY(order_id) REFERENCES t_store_orders (order_id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_tickets_store_id ON t_pharmacy_tickets (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_counters (
    opening NUMERIC(12, 2) NOT NULL,
    closing NUMERIC(12, 2),
    expected NUMERIC(12, 2),
    closed_at TIMESTAMP WITH TIME ZONE,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_counters_store_id ON t_pharmacy_counters (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_sale_events (
    ticket_id INTEGER,
    counter_id INTEGER,
    action VARCHAR(24) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    method VARCHAR(20),
    note VARCHAR(300),
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(ticket_id) REFERENCES t_pharmacy_tickets (id),
    FOREIGN KEY(counter_id) REFERENCES t_pharmacy_counters (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_sale_events_store_id ON t_pharmacy_sale_events (store_id);

CREATE OR REPLACE FUNCTION smartstock.protect_pharmacy_sale_events()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Pharmacy sale history is append-only';
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pharmacy_sale_guard'
                   AND tgrelid = 'smartstock.t_pharmacy_sale_events'::regclass) THEN
        CREATE TRIGGER pharmacy_sale_guard BEFORE UPDATE OR DELETE OR TRUNCATE
        ON smartstock.t_pharmacy_sale_events FOR EACH STATEMENT
        EXECUTE FUNCTION smartstock.protect_pharmacy_sale_events();
    END IF;
END $$;
COMMIT;
