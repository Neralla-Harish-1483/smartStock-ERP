from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.login import router as login_router
from app.routes.warehouses import router as warehouse_router
from app.routes.category_routes import router as category_router
from app.routes.unit_routes import router as unit_router   
from app.routes.roles import router as roles_router
from app.routes.users import router as users_router
from app.routes.stores import router as stores_router
from app.routes.approval_routes import router as approval_router
from app.routes.onboard_routes import router as onboard_router
from app.routes.products_routes import router as products_router
from app.routes.suppliers_routes import router as supplier_router
from app.routes.manufacturer_routes import router as manufacturer_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(login_router)
app.include_router(warehouse_router)
app.include_router(category_router)
app.include_router(unit_router)   
app.include_router(roles_router)
app.include_router(users_router)
app.include_router(stores_router)
app.include_router(approval_router)
app.include_router(onboard_router)
app.include_router(products_router)
app.include_router(supplier_router)
app.include_router(manufacturer_router)
