-- it will tell how many tables are there in the current schema
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'smartstock'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- this will create a new schema 
CREATE SCHEMA IF NOT EXISTS smartstock;

-- if table need to change from one schema to other schema  
ALTER TABLE public.table_name
SET SCHEMA smartstock;

-- if we want to move all tables from schema to other schema then this 
SELECT
    'ALTER TABLE public.' || quote_ident(tablename) ||
    ' SET SCHEMA smartstock;'
FROM pg_tables
WHERE schemaname = 'public';

## Storefront and POS orders

Customer pickup orders and owner POS bills are stored in `t_store_orders` and
`t_store_order_items`. The FastAPI startup table creation adds these tables to
existing databases; `DataBase-Tables/tables/t_store_orders.sql` contains the
equivalent PostgreSQL DDL for installations managed outside the application.
Run `DataBase-Tables/tables/migrate_customer_accounts.sql` on existing
databases to add customer accounts, fulfillment details, and payment timestamps.
The migration backfills the payment timestamp for orders already marked paid.

## Store-owned catalog

Store product details and category copies are stored in `t_store_product_details`
and `t_store_categories`; changes made by a store owner do not modify the shared
product or category catalog. New store-only backing products are marked with
`t_products.is_store_local` and excluded from the global product management API.
FastAPI startup creates the store catalog tables and adds the marker column to
existing databases. `DataBase-Tables/tables/t_store_catalog.sql` contains the
equivalent PostgreSQL DDL for installations managed outside the application.


