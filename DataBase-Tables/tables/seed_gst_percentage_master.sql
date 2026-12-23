-- Run after the backend has created the smartstock schema and master tables.
-- Safe to rerun: existing matching GST percentage values are reused.

BEGIN;

INSERT INTO smartstock.t_mastertypes (
    master_type_name,
    master_type_description,
    is_active,
    is_deleted
)
SELECT
    'GST Percentage',
    'GST percentage options used by category records.',
    TRUE,
    FALSE
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('GST Percentage')
)
ON CONFLICT DO NOTHING;

UPDATE smartstock.t_mastertypes
SET is_active = TRUE, is_deleted = FALSE
WHERE lower(trim(master_type_name)) = lower('GST Percentage');

WITH gst_type AS (
    SELECT master_type_id
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('GST Percentage')
    ORDER BY master_type_id
    LIMIT 1
),
seed_values(master_name, master_code) AS (
    VALUES
        ('0% (Exempt)', 'GST-0'),
        ('5%', 'GST-5'),
        ('12%', 'GST-12'),
        ('18%', 'GST-18'),
        ('28%', 'GST-28')
)
UPDATE smartstock.t_masters AS existing
SET is_active = TRUE, is_deleted = FALSE
FROM gst_type, seed_values
WHERE existing.master_type_id = gst_type.master_type_id
  AND lower(existing.master_name) = lower(seed_values.master_name);

WITH gst_type AS (
    SELECT master_type_id
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('GST Percentage')
    ORDER BY master_type_id
    LIMIT 1
),
seed_values(master_name, master_code) AS (
    VALUES
        ('0% (Exempt)', 'GST-0'),
        ('5%', 'GST-5'),
        ('12%', 'GST-12'),
        ('18%', 'GST-18'),
        ('28%', 'GST-28')
)
INSERT INTO smartstock.t_masters (
    master_type_id,
    master_name,
    master_code,
    is_active,
    is_deleted
)
SELECT
    gst_type.master_type_id,
    seed_values.master_name,
    seed_values.master_code,
    TRUE,
    FALSE
FROM gst_type
CROSS JOIN seed_values
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_masters AS existing
    WHERE existing.master_type_id = gst_type.master_type_id
      AND lower(existing.master_name) = lower(seed_values.master_name)
)
ON CONFLICT DO NOTHING;

COMMIT;

SELECT item.master_name, item.master_code
FROM smartstock.t_masters AS item
JOIN smartstock.t_mastertypes AS item_type
  ON item_type.master_type_id = item.master_type_id
WHERE lower(trim(item_type.master_type_name)) = lower('GST Percentage')
  AND item.is_active = TRUE
  AND item.is_deleted = FALSE
ORDER BY item.master_name;
