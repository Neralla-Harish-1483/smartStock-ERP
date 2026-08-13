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


