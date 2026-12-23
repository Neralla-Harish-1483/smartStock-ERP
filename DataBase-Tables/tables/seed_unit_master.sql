-- Run after the backend has created the smartstock schema and master tables.
-- Safe to rerun: existing matching unit values are reused.

BEGIN;

INSERT INTO smartstock.t_mastertypes (
    master_type_name,
    master_type_description,
    is_active,
    is_deleted
)
SELECT
    'Unit',
    'Units used by category inventory settings.',
    TRUE,
    FALSE
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('Unit')
)
ON CONFLICT DO NOTHING;

UPDATE smartstock.t_mastertypes
SET is_active = TRUE, is_deleted = FALSE
WHERE lower(trim(master_type_name)) = lower('Unit');

WITH unit_type AS (
    SELECT master_type_id
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('Unit')
    ORDER BY master_type_id
    LIMIT 1
),
seed_values(master_name, master_code) AS (
    VALUES
        ('Pieces', 'UNIT-PIECES'),
        ('Kilogram', 'UNIT-KILOGRAM'),
        ('Gram', 'UNIT-GRAM'),
        ('Liter', 'UNIT-LITER'),
        ('Milliliter', 'UNIT-MILLILITER'),
        ('Meter', 'UNIT-METER'),
        ('Centimeter', 'UNIT-CENTIMETER'),
        ('Inch', 'UNIT-INCH'),
        ('Box', 'UNIT-BOX'),
        ('Pack', 'UNIT-PACK'),
        ('Packet', 'UNIT-PACKET'),
        ('Carton', 'UNIT-CARTON'),
        ('Dozen', 'UNIT-DOZEN'),
        ('Feet', 'UNIT-FEET')
)
UPDATE smartstock.t_masters AS existing
SET is_active = TRUE, is_deleted = FALSE
FROM unit_type, seed_values
WHERE existing.master_type_id = unit_type.master_type_id
  AND lower(existing.master_name) = lower(seed_values.master_name);

WITH unit_type AS (
    SELECT master_type_id
    FROM smartstock.t_mastertypes
    WHERE lower(trim(master_type_name)) = lower('Unit')
    ORDER BY master_type_id
    LIMIT 1
),
seed_values(master_name, master_code) AS (
    VALUES
        ('Pieces', 'UNIT-PIECES'),
        ('Kilogram', 'UNIT-KILOGRAM'),
        ('Gram', 'UNIT-GRAM'),
        ('Liter', 'UNIT-LITER'),
        ('Milliliter', 'UNIT-MILLILITER'),
        ('Meter', 'UNIT-METER'),
        ('Centimeter', 'UNIT-CENTIMETER'),
        ('Inch', 'UNIT-INCH'),
        ('Box', 'UNIT-BOX'),
        ('Pack', 'UNIT-PACK'),
        ('Packet', 'UNIT-PACKET'),
        ('Carton', 'UNIT-CARTON'),
        ('Dozen', 'UNIT-DOZEN'),
        ('Feet', 'UNIT-FEET')
)
INSERT INTO smartstock.t_masters (
    master_type_id,
    master_name,
    master_code,
    is_active,
    is_deleted
)
SELECT
    unit_type.master_type_id,
    seed_values.master_name,
    seed_values.master_code,
    TRUE,
    FALSE
FROM unit_type
CROSS JOIN seed_values
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_masters AS existing
    WHERE existing.master_type_id = unit_type.master_type_id
      AND lower(existing.master_name) = lower(seed_values.master_name)
)
ON CONFLICT DO NOTHING;

COMMIT;

SELECT item.master_name, item.master_code
FROM smartstock.t_masters AS item
JOIN smartstock.t_mastertypes AS item_type
  ON item_type.master_type_id = item.master_type_id
WHERE lower(trim(item_type.master_type_name)) = lower('Unit')
  AND item.is_active = TRUE
  AND item.is_deleted = FALSE
ORDER BY item.master_name;
