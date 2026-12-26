BEGIN;

SET LOCAL search_path = smartstock;

CREATE TABLE IF NOT EXISTS t_pharmacy_medicines (
    product_id INTEGER NOT NULL,
    generic_name VARCHAR(160) NOT NULL,
    manufacturer VARCHAR(160) NOT NULL,
    composition VARCHAR(500) NOT NULL,
    strength VARCHAR(80) NOT NULL,
    dosage_form VARCHAR(80) NOT NULL,
    hsn VARCHAR(20) NOT NULL,
    storage VARCHAR(200) NOT NULL,
    prescription BOOLEAN NOT NULL,
    units_per_strip INTEGER NOT NULL,
    strips_per_box INTEGER NOT NULL,
    alert_days INTEGER NOT NULL,
    minimum_stock INTEGER NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, product_id),
    CHECK (units_per_strip > 0 AND strips_per_box > 0),
    FOREIGN KEY(product_id) REFERENCES t_products (product_id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_medicines_store_id ON t_pharmacy_medicines (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_suppliers (
    code VARCHAR(50) NOT NULL,
    name VARCHAR(160) NOT NULL,
    contact VARCHAR(120) NOT NULL,
    licence VARCHAR(80) NOT NULL,
    gstin VARCHAR(20),
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, code),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_suppliers_store_id ON t_pharmacy_suppliers (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_purchases (
    supplier_id INTEGER NOT NULL,
    reference VARCHAR(60) NOT NULL,
    lines JSON NOT NULL,
    cancelled BOOLEAN NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, reference),
    FOREIGN KEY(supplier_id) REFERENCES t_pharmacy_suppliers (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_purchases_store_id ON t_pharmacy_purchases (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_batches (
    purchase_id INTEGER NOT NULL,
    medicine_id INTEGER NOT NULL,
    invoice VARCHAR(80) NOT NULL,
    number VARCHAR(80) NOT NULL,
    manufactured DATE NOT NULL,
    expires DATE NOT NULL,
    unit_cost NUMERIC(12, 2) NOT NULL,
    received INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    state VARCHAR(20) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, medicine_id, number, purchase_id, invoice),
    CHECK (quantity >= 0 AND quantity <= received AND received > 0),
    CHECK (expires > manufactured AND unit_cost >= 0),
    FOREIGN KEY(purchase_id) REFERENCES t_pharmacy_purchases (id),
    FOREIGN KEY(medicine_id) REFERENCES t_pharmacy_medicines (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_batches_store_id ON t_pharmacy_batches (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_movements (
    batch_id INTEGER NOT NULL,
    action VARCHAR(20) NOT NULL,
    delta INTEGER NOT NULL,
    balance INTEGER NOT NULL,
    reason VARCHAR(300) NOT NULL,
    temperature NUMERIC(5, 2),
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(batch_id) REFERENCES t_pharmacy_batches (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_movements_store_id ON t_pharmacy_movements (store_id);

CREATE OR REPLACE FUNCTION smartstock.protect_pharmacy_movements()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Pharmacy movement history is append-only';
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pharmacy_history_guard'
                   AND tgrelid = 'smartstock.t_pharmacy_movements'::regclass) THEN
        CREATE TRIGGER pharmacy_history_guard BEFORE UPDATE OR DELETE OR TRUNCATE
        ON smartstock.t_pharmacy_movements FOR EACH STATEMENT
        EXECUTE FUNCTION smartstock.protect_pharmacy_movements();
    END IF;
END $$;
COMMIT;
