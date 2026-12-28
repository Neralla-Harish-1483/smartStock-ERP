# Alembic revisions

Revision files for the dedicated `bizverse_delivery` schema live in `versions/`. Revisions `20261227_01` through `20261227_03` are additive and have not been applied to a database. The PostgreSQL server must have PostGIS installed; this migration does not install server extensions. Configure `DATABASE_URL` in the migration environment; the placeholder in `alembic.ini` is not a usable credential. Alembic state is isolated in `public.bizverse_delivery_alembic_version`. Review offline SQL and run against a disposable PostgreSQL/PostGIS database before deployment.
