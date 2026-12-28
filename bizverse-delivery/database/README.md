# BizVerse Go delivery database

Delivery API tables and partner account/payment-ledger data use SmartStock's `smartstock` PostgreSQL schema. Alembic version metadata is also stored in `smartstock`; all delivery tables remain in the shared schema.

Revisions `20261227_01` through `20261227_03` create the delivery engine, finance ledger, and delivery admin accounts. Revision `20261227_04` moves those tables into `smartstock`. Revision `20261227_05` adds partner application credentials. The PostgreSQL server must have PostGIS installed before applying the initial delivery-engine migration.

Set `DATABASE_URL` in the delivery API environment, inspect the pending SQL, and deliberately run `alembic upgrade head`. Do not create a `bizverse_delivery` business schema. The migration will fail if identically named tables already exist in `smartstock` rather than overwrite them.
