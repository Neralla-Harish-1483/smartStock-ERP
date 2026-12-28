from functools import lru_cache
from typing import Literal
from uuid import UUID

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_name: str = "BizVerse Go Delivery API"
    api_v1_prefix: str = "/api/v1/delivery"
    allowed_origins: list[str] = Field(default_factory=lambda: ["http://localhost:4300", "http://localhost:8081", "https://localhost"])
    database_url: str | None = None
    redis_url: str | None = None
    jwt_secret_key: str | None = Field(default=None, min_length=32)
    jwt_algorithm: Literal["HS256"] = "HS256"
    jwt_issuer: str = "bizverse-go-delivery"
    dispatch_radius_meters: int = 5000
    dispatch_offer_batch_size: int = Field(default=5, ge=1, le=20)
    dispatch_max_location_accuracy_meters: int = Field(default=100, ge=10, le=1000)
    dispatch_offer_ttl_seconds: int = 45
    tracking_token_ttl_seconds: int = 1800
    otp_pepper: str | None = Field(default=None, min_length=32)
    road_distance_multiplier: float = Field(default=1.35, ge=1, le=3)
    public_partner_tenant_id: UUID | None = None
    partner_default_zone_code: str = "DEFAULT"


@lru_cache
def get_settings() -> Settings:
    return Settings()
