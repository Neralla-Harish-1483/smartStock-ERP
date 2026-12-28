-- Additive BizVerse order fields used by the BizVerse Go delivery adapter.
-- Run against the BizVerse database before deploying the Phase 4 backend.
BEGIN;

ALTER TABLE smartstock.t_store_orders
    ADD COLUMN IF NOT EXISTS delivery_request_id VARCHAR(36),
    ADD COLUMN IF NOT EXISTS delivery_state VARCHAR(40),
    ADD COLUMN IF NOT EXISTS delivery_latitude NUMERIC(10, 7),
    ADD COLUMN IF NOT EXISTS delivery_longitude NUMERIC(10, 7),
    ADD COLUMN IF NOT EXISTS request_idempotency_key VARCHAR(160),
    ADD COLUMN IF NOT EXISTS request_fingerprint VARCHAR(64);

CREATE INDEX IF NOT EXISTS ix_t_store_orders_delivery_request_id
    ON smartstock.t_store_orders (delivery_request_id)
    WHERE delivery_request_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_t_store_orders_request_idempotency_key
    ON smartstock.t_store_orders (request_idempotency_key)
    WHERE request_idempotency_key IS NOT NULL;

COMMIT;

-- Rollback (manual, only after stopping the Phase 4 backend):
-- DROP INDEX IF EXISTS ix_t_store_orders_delivery_request_id;
-- DROP INDEX IF EXISTS uq_t_store_orders_request_idempotency_key;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS request_fingerprint;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS request_idempotency_key;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS delivery_longitude;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS delivery_latitude;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS delivery_state;
-- ALTER TABLE t_store_orders DROP COLUMN IF EXISTS delivery_request_id;
