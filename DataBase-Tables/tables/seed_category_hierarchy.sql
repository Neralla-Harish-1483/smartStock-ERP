-- Sample category hierarchy for category/subcategory selection on brands.
-- Safe to rerun: existing category names are not duplicated or modified.

BEGIN;

INSERT INTO smartstock.t_category (
    category_name,
    category_type,
    category_code,
    display_order,
    is_active,
    description,
    default_unit,
    low_stock_alert,
    reorder_level,
    is_barcode_required,
    is_batch_required,
    is_expiry_required,
    is_manufacturing_required,
    is_stock_tracking_enabled,
    is_gst_applicable,
    gst_percentage,
    is_marketplace_visible,
    is_featured,
    is_discount_allowed,
    is_return_allowed,
    sort_priority,
    remarks,
    parent_category_id,
    is_deleted
)
SELECT
    seed.category_name,
    seed.category_type,
    seed.category_code,
    seed.display_order,
    TRUE,
    seed.description,
    'Pieces',
    0,
    0,
    FALSE,
    FALSE,
    FALSE,
    FALSE,
    TRUE,
    TRUE,
    18.00,
    TRUE,
    FALSE,
    TRUE,
    TRUE,
    seed.display_order,
    'Sample data for manufacturer brand category selection.',
    NULL,
    FALSE
FROM (
    VALUES
        ('Electronics', 'electronics', 'DEMO-ELECTRONICS', 100,
         'Sample parent category for manufacturer brand setup.'),
        ('Grocery', 'grocery', 'DEMO-GROCERY', 200,
         'Sample parent category for manufacturer brand setup.')
) AS seed(category_name, category_type, category_code, display_order, description)
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_category AS existing
    WHERE lower(trim(existing.category_name)) = lower(seed.category_name)
)
ON CONFLICT (category_name) DO NOTHING;

WITH seed(
    category_name,
    category_type,
    category_code,
    display_order,
    description,
    parent_category_name
) AS (
    VALUES
        ('Mobile Phones', 'electronics', 'DEMO-MOBILE-PHONES', 101,
         'Sample subcategory for Electronics.', 'Electronics'),
        ('Laptops', 'electronics', 'DEMO-LAPTOPS', 102,
         'Sample subcategory for Electronics.', 'Electronics'),
        ('Snacks', 'grocery', 'DEMO-SNACKS', 201,
         'Sample subcategory for Grocery.', 'Grocery'),
        ('Beverages', 'grocery', 'DEMO-BEVERAGES', 202,
         'Sample subcategory for Grocery.', 'Grocery')
)
INSERT INTO smartstock.t_category (
    category_name,
    category_type,
    category_code,
    display_order,
    is_active,
    description,
    default_unit,
    low_stock_alert,
    reorder_level,
    is_barcode_required,
    is_batch_required,
    is_expiry_required,
    is_manufacturing_required,
    is_stock_tracking_enabled,
    is_gst_applicable,
    gst_percentage,
    is_marketplace_visible,
    is_featured,
    is_discount_allowed,
    is_return_allowed,
    sort_priority,
    remarks,
    parent_category_id,
    is_deleted
)
SELECT
    seed.category_name,
    seed.category_type,
    seed.category_code,
    seed.display_order,
    TRUE,
    seed.description,
    'Pieces',
    0,
    0,
    FALSE,
    FALSE,
    FALSE,
    FALSE,
    TRUE,
    TRUE,
    18.00,
    TRUE,
    FALSE,
    TRUE,
    TRUE,
    seed.display_order,
    'Sample data for manufacturer brand category selection.',
    parent.category_id,
    FALSE
FROM seed
JOIN smartstock.t_category AS parent
  ON lower(trim(parent.category_name)) = lower(seed.parent_category_name)
 AND parent.is_deleted = FALSE
WHERE NOT EXISTS (
    SELECT 1
    FROM smartstock.t_category AS existing
    WHERE lower(trim(existing.category_name)) = lower(seed.category_name)
)
ON CONFLICT (category_name) DO NOTHING;

COMMIT;

SELECT child.category_name AS subcategory, parent.category_name AS category
FROM smartstock.t_category AS child
JOIN smartstock.t_category AS parent
  ON parent.category_id = child.parent_category_id
WHERE child.category_code IN (
    'DEMO-MOBILE-PHONES',
    'DEMO-LAPTOPS',
    'DEMO-SNACKS',
    'DEMO-BEVERAGES'
)
ORDER BY parent.category_name, child.category_name;
