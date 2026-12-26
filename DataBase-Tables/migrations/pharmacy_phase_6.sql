BEGIN;
SET LOCAL search_path TO smartstock;
CREATE TABLE IF NOT EXISTS smartstock.t_pharmacy_journal (
    id SERIAL PRIMARY KEY,
    store_id INTEGER NOT NULL REFERENCES t_stores(store_id),
    created_by INTEGER NOT NULL REFERENCES t_users(userid),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reference VARCHAR(200) NOT NULL,
    day DATE NOT NULL,
    kind VARCHAR(20) NOT NULL,
    details JSON NOT NULL,
    UNIQUE(store_id, reference)
);
CREATE INDEX IF NOT EXISTS ix_pharmacy_journal_day ON t_pharmacy_journal(store_id,day);
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='pharmacy_journal_guard'
                 AND tgrelid='smartstock.t_pharmacy_journal'::regclass) THEN
    CREATE TRIGGER pharmacy_journal_guard BEFORE UPDATE OR DELETE OR TRUNCATE
    ON smartstock.t_pharmacy_journal FOR EACH STATEMENT
    EXECUTE FUNCTION smartstock.protect_pharmacy_staff_events();
 END IF;
END $$;
COMMIT;
