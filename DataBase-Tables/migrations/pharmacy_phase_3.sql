BEGIN;

SET LOCAL search_path = smartstock;

CREATE TABLE IF NOT EXISTS t_pharmacy_locations (
    parent_id INTEGER,
    kind VARCHAR(12) NOT NULL,
    code VARCHAR(24) NOT NULL,
    path VARCHAR(100) NOT NULL,
    position INTEGER,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, path),
    FOREIGN KEY(parent_id) REFERENCES t_pharmacy_locations (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_locations_store_id ON t_pharmacy_locations (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_placements (
    batch_id INTEGER NOT NULL,
    bin_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (store_id, batch_id, bin_id),
    CHECK (quantity >= 0),
    FOREIGN KEY(batch_id) REFERENCES t_pharmacy_batches (id),
    FOREIGN KEY(bin_id) REFERENCES t_pharmacy_locations (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_placements_store_id ON t_pharmacy_placements (store_id);

CREATE TABLE IF NOT EXISTS t_pharmacy_transfers (
    batch_id INTEGER NOT NULL,
    source_id INTEGER,
    destination_id INTEGER,
    action VARCHAR(20) NOT NULL,
    quantity INTEGER NOT NULL,
    reason VARCHAR(300) NOT NULL,
    id SERIAL NOT NULL,
    store_id INTEGER NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    CHECK (quantity > 0),
    FOREIGN KEY(batch_id) REFERENCES t_pharmacy_batches (id),
    FOREIGN KEY(source_id) REFERENCES t_pharmacy_locations (id),
    FOREIGN KEY(destination_id) REFERENCES t_pharmacy_locations (id),
    FOREIGN KEY(store_id) REFERENCES t_stores (store_id)
);

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_transfers_store_id ON t_pharmacy_transfers (store_id);

CREATE OR REPLACE FUNCTION smartstock.protect_pharmacy_transfers()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Pharmacy movement history is append-only';
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'pharmacy_transfer_guard'
                   AND tgrelid = 'smartstock.t_pharmacy_transfers'::regclass) THEN
        CREATE TRIGGER pharmacy_transfer_guard BEFORE UPDATE OR DELETE OR TRUNCATE
        ON smartstock.t_pharmacy_transfers FOR EACH STATEMENT
        EXECUTE FUNCTION smartstock.protect_pharmacy_transfers();
    END IF;
END $$;
COMMIT;
