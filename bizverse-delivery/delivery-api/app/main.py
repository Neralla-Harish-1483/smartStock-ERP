from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import router as v1_router
from app.core.config import get_settings
from app.core.realtime import close_realtime, connect_realtime

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    await connect_realtime()
    try:
        yield
    finally:
        await close_realtime()


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Delivery platform API for the BizVerse ecosystem.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Request-ID"],
)
app.include_router(v1_router, prefix=settings.api_v1_prefix)
