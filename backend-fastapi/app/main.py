from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app import db_models
from app.databasemodels import general as _general_models
from app.databasemodels import manufacturer as _manufacturer_models
from app.env import engine
from app.routes.pharmacy_operations import router as operations_router
from app.routes.pharmacy_finance import router as finance_router
from app.routes.pharmacy_workforce import router as workforce_router
from app.routes.pharmacy_sales import router as pharmacy_sales_router
from app.routes.pharmacy import router as pharmacy_router
from app.routes.login import router as login_router
from app.routes.warehouses import router as warehouse_router
from app.routes.category_routes import router as category_router
from app.routes.unit_routes import router as unit_router   
from app.routes.roles import router as roles_router
from app.routes.users import router as users_router
from app.routes.stores import router as stores_router
from app.routes.store_orders import router as store_orders_router
from app.routes.approval_routes import router as approval_router
from app.routes.onboard_routes import router as onboard_router
from app.routes.products_routes import router as products_router
from app.routes.suppliers_routes import router as supplier_router
from app.routes.manufacturer_routes import router as manufacturer_router
from app.routes.departments import router as departments_router
from app.routes.designations import router as designations_router
from app.routes.master_routes import router as master_router
from app.services.master_service import (
    migrate_category_types_to_masters,
    migrate_gst_rates_to_masters,
    migrate_manufacturer_options_to_masters,
    migrate_manufacturer_types_to_masters,
    migrate_units_to_masters,
)
from app.services.approval_status_service import migrate_approval_statuses
from app.services.product_image_storage import UPLOADS_ROOT

app = FastAPI(title="BizVerse")
UPLOADS_ROOT.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOADS_ROOT), name="uploads")


@app.on_event("startup")
def create_database_tables():
    with engine.begin() as connection:
        connection.execute(text("CREATE SCHEMA IF NOT EXISTS smartstock"))
    db_models.Base.metadata.create_all(bind=engine)
    with engine.begin() as connection:
        connection.execute(
            text(
                "ALTER TABLE smartstock.t_store_onboarding_history "
                "DROP CONSTRAINT IF EXISTS t_store_onboarding_history_previous_status_fkey"
            )
        )
        connection.execute(
            text(
                "ALTER TABLE smartstock.t_store_onboarding_history "
                "DROP CONSTRAINT IF EXISTS t_store_onboarding_history_current_status_fkey"
            )
        )
        connection.execute(
            text(
                "ALTER TABLE smartstock.t_store_onboarding_history "
                "DROP CONSTRAINT IF EXISTS fk_history_prev_status"
            )
        )
        connection.execute(
            text(
                "ALTER TABLE smartstock.t_store_onboarding_history "
                "DROP CONSTRAINT IF EXISTS fk_history_current_status"
            )
        )
        connection.execute(
            text(
                "ALTER TABLE smartstock.t_products "
                "ADD COLUMN IF NOT EXISTS is_store_local BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
        migrate_approval_statuses(connection)
        migrate_manufacturer_types_to_masters(connection)
        migrate_manufacturer_options_to_masters(connection)
        migrate_category_types_to_masters(connection)
        migrate_gst_rates_to_masters(connection)
        migrate_units_to_masters(connection)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pharmacy_router)
app.include_router(pharmacy_sales_router)
app.include_router(workforce_router)
app.include_router(finance_router)
app.include_router(operations_router)
app.include_router(login_router)
app.include_router(warehouse_router)
app.include_router(category_router)
app.include_router(unit_router)   
app.include_router(roles_router)
app.include_router(users_router)
app.include_router(stores_router)
app.include_router(store_orders_router)
app.include_router(approval_router)
app.include_router(onboard_router)
app.include_router(products_router)
app.include_router(supplier_router)
app.include_router(manufacturer_router)
app.include_router(departments_router)
app.include_router(designations_router)
app.include_router(master_router)
