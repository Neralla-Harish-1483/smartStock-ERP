BEGIN;
SET LOCAL search_path TO smartstock;

CREATE TABLE IF NOT EXISTS t_pharmacy_categories (
    id SERIAL PRIMARY KEY,
    store_id INTEGER NOT NULL REFERENCES t_stores(store_id),
    created_by INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    name VARCHAR(100) NOT NULL,
    store_category_id INTEGER NOT NULL REFERENCES t_store_categories(store_category_id),
    CONSTRAINT uq_pharmacy_category_name UNIQUE(store_id, name),
    CONSTRAINT uq_pharmacy_category_store_category UNIQUE(store_id, store_category_id)
);

ALTER TABLE t_pharmacy_medicines
    ADD COLUMN IF NOT EXISTS pharmacy_category_id INTEGER
    REFERENCES t_pharmacy_categories(id);

-- Copy only categories already assigned to Pharmacy medicines. Disambiguate
-- same-named legacy store categories so every existing medicine gets a link.
INSERT INTO t_pharmacy_categories(store_id,created_by,name,store_category_id)
SELECT DISTINCT m.store_id,m.created_by,
       CASE WHEN EXISTS (
           SELECT 1 FROM t_store_categories duplicate
           WHERE duplicate.store_id=sc.store_id
             AND lower(duplicate.category_name)=lower(sc.category_name)
             AND duplicate.store_category_id < sc.store_category_id
       ) THEN sc.category_name || ' (' || sc.store_category_id || ')'
         ELSE sc.category_name END,
       d.store_category_id
FROM t_pharmacy_medicines m
JOIN t_store_product_details d ON d.product_id=m.product_id AND d.store_id=m.store_id
JOIN t_store_categories sc ON sc.store_category_id=d.store_category_id AND sc.store_id=m.store_id
ON CONFLICT (store_id,name) DO NOTHING;

UPDATE t_pharmacy_medicines m
SET pharmacy_category_id=pc.id
FROM t_store_product_details d
JOIN t_pharmacy_categories pc ON pc.store_category_id=d.store_category_id
WHERE d.store_id=m.store_id AND d.product_id=m.product_id
  AND pc.store_id=m.store_id AND m.pharmacy_category_id IS NULL;

CREATE INDEX IF NOT EXISTS ix_t_pharmacy_categories_store_id
    ON t_pharmacy_categories(store_id);

ALTER TABLE t_pharmacy_medicines
    ALTER COLUMN pharmacy_category_id SET NOT NULL;
COMMIT;
