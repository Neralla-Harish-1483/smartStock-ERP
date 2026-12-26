-- Run once on existing PostgreSQL databases. Business Type is master type 18.
BEGIN;
ALTER TABLE t_stores ADD COLUMN business_type_id INT REFERENCES t_masters(master_id);

UPDATE t_stores AS s
SET business_type_id = (
    SELECT m.master_id
    FROM t_masters AS m
    WHERE m.master_type_id = 18
      AND lower(trim(m.master_name)) = CASE lower(trim(s.business_type))
          WHEN 'grocery & essentials' THEN 'grocery'
          ELSE lower(trim(s.business_type))
      END
)
WHERE NULLIF(trim(s.business_type), '') IS NOT NULL;

-- The scalar subquery rejects ambiguous matches. Reject missing names too.
DO $$
DECLARE
    missing_names TEXT;
BEGIN
    SELECT string_agg(DISTINCT business_type, ', ') INTO missing_names
    FROM t_stores
    WHERE NULLIF(trim(business_type), '') IS NOT NULL AND business_type_id IS NULL;
    IF missing_names IS NOT NULL THEN
        RAISE EXCEPTION 'Unmapped business types: %', missing_names;
    END IF;
END $$;

ALTER TABLE t_stores DROP COLUMN business_type;
ALTER TABLE t_stores RENAME COLUMN business_type_id TO business_type;
COMMIT;
