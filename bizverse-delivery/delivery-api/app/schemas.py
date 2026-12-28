from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

VehicleType = Literal["BICYCLE", "E_BICYCLE", "MOTORCYCLE", "SCOOTER", "AUTO", "MINI_TRUCK", "COMMERCIAL"]
Latitude = Annotated[Decimal, Field(ge=Decimal("-90"), le=Decimal("90"))]
Longitude = Annotated[Decimal, Field(ge=Decimal("-180"), le=Decimal("180"))]
Code = Annotated[str, StringConstraints(pattern=r"^\d{4,8}$")]


def _normalize_auth_email(value: str) -> str:
    normalized = value.strip().casefold()
    local, separator, domain = normalized.partition("@")
    labels = domain.split(".")
    if (
        separator != "@"
        or normalized.count("@") != 1
        or not local
        or len(local) > 64
        or any(ch.isspace() for ch in normalized)
        or len(labels) < 2
        or any(not label or label.startswith("-") or label.endswith("-") for label in labels)
    ):
        raise ValueError("Enter a valid email address")
    return normalized


def _normalize_partner_mobile(value: str) -> str:
    normalized = "".join(char for char in value.strip() if char.isdigit() or char == "+")
    if len(normalized) < 7 or len(normalized) > 16 or normalized.count("+") > 1 or ("+" in normalized and not normalized.startswith("+")):
        raise ValueError("Enter a valid mobile number")
    return normalized


class PricingRuleCreate(BaseModel):
    zone_code: str = Field(default="DEFAULT", min_length=1, max_length=80)
    vehicle_type: VehicleType | Literal["ANY"] = "ANY"
    currency: str = Field(default="INR", pattern=r"^[A-Z]{3}$")
    version: int = Field(ge=1)
    base_customer_fee: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    per_km_customer_fee: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    per_kg_customer_fee: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    base_partner_earning: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    per_km_partner_earning: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    per_kg_partner_earning: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    business_contribution: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    platform_commission_percent: Decimal = Field(default=Decimal("0"), ge=0, le=100, max_digits=5, decimal_places=2)
    tax_percent: Decimal = Field(default=Decimal("0"), ge=0, le=100, max_digits=5, decimal_places=2)
    active: bool = True


class QuoteRequest(BaseModel):
    zone_code: str = Field(default="DEFAULT", max_length=80)
    vehicle_type: VehicleType | None = None
    pickup_latitude: Latitude
    pickup_longitude: Longitude
    dropoff_latitude: Latitude
    dropoff_longitude: Longitude
    package_weight_kg: Decimal = Field(default=Decimal("1"), gt=0, le=Decimal("500"), max_digits=8, decimal_places=2)


class QuoteResponse(BaseModel):
    zone_code: str
    pricing_version: int
    currency: str
    estimated_distance_km: Decimal
    estimated_duration_minutes: int
    customer_delivery_fee: Decimal
    tax_amount: Decimal
    business_contribution: Decimal
    platform_commission: Decimal
    partner_earnings: Decimal
    platform_revenue: Decimal


class DeliveryRequestCreate(QuoteRequest):
    external_order_id: str = Field(min_length=1, max_length=120)
    external_business_id: str = Field(min_length=1, max_length=120)
    external_store_id: str = Field(min_length=1, max_length=120)
    external_customer_id: str | None = Field(default=None, max_length=120)
    store_display_name: str = Field(min_length=1, max_length=150)
    pickup_address: str = Field(min_length=1, max_length=500)
    dropoff_address: str = Field(min_length=1, max_length=1000)
    dropoff_area: str = Field(min_length=1, max_length=180)
    pickup_code: Code
    delivery_code: Code
    package_count: int = Field(default=1, ge=1, le=100)
    package_type: str = Field(default="GENERAL", max_length=50)
    payment_mode: Literal["PREPAID", "COD", "SPLIT"] = "PREPAID"
    scheduled_for: datetime | None = None

    @field_validator("external_order_id", "external_business_id", "external_store_id", "external_customer_id", mode="before")
    @classmethod
    def normalize_bizverse_ids(cls, value: object) -> object:
        if isinstance(value, (int, UUID)):
            return str(value)
        return value

    @field_validator("scheduled_for")
    @classmethod
    def scheduled_time_must_have_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and (value.tzinfo is None or value.utcoffset() is None):
            raise ValueError("scheduled_for must include a timezone")
        return value


class DeliveryRequestResponse(QuoteResponse):
    id: UUID
    external_order_id: str
    state: str
    created_at: datetime
    idempotent_replay: bool = False


class PartnerCreate(BaseModel):
    external_partner_id: str = Field(min_length=1, max_length=100)
    vehicle_type: VehicleType
    max_weight_kg: Decimal = Field(default=Decimal("20"), gt=0, le=Decimal("500"), max_digits=8, decimal_places=2)
    zone_code: str = Field(default="DEFAULT", max_length=80)
    verification_status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "ADDITIONAL_INFORMATION_REQUIRED", "APPROVED", "REJECTED", "SUSPENDED"] = "UNDER_REVIEW"

    @field_validator("external_partner_id", mode="before")
    @classmethod
    def normalize_partner_id(cls, value: object) -> object:
        if isinstance(value, (int, UUID)):
            return str(value)
        return value


class PartnerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    tenant_id: UUID
    external_partner_id: str
    vehicle_type: str
    max_weight_kg: Decimal
    zone_code: str
    verification_status: str
    is_online: bool


class AvailabilityResponse(BaseModel):
    partner_id: UUID
    is_online: bool
    changed_at: datetime


class PartnerAvailabilityUpdate(BaseModel):
    is_online: bool


class PartnerVerificationUpdate(BaseModel):
    verification_status: Literal["UNDER_REVIEW", "ADDITIONAL_INFORMATION_REQUIRED", "APPROVED", "REJECTED", "SUSPENDED"]
    note: str | None = Field(default=None, max_length=500)


class LocationUpdate(BaseModel):
    latitude: Latitude
    longitude: Longitude
    accuracy_meters: int = Field(ge=0, le=1000)
    recorded_at: datetime

    @field_validator("recorded_at")
    @classmethod
    def recorded_time_must_have_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("recorded_at must include a timezone")
        return value


class DispatchResponse(BaseModel):
    request_id: UUID
    eligible_partners: int
    offers_created: int
    radius_meters: int
    status: str


class OfferResponse(BaseModel):
    assignment_id: UUID
    request_id: UUID
    store_display_name: str
    pickup_latitude: Decimal
    pickup_longitude: Decimal
    approximate_dropoff_area: str
    pickup_distance_km: Decimal
    delivery_distance_km: Decimal
    estimated_duration_minutes: int
    estimated_partner_earnings: Decimal
    currency: str
    package_type: str
    package_count: int
    payment_mode: str
    expires_at: datetime


class PartnerDeliveryResponse(BaseModel):
    id: UUID
    external_order_id: str
    store_display_name: str
    pickup_address: str
    dropoff_address: str
    dropoff_area: str
    state: str
    package_count: int
    package_weight_kg: Decimal
    package_type: str
    payment_mode: str
    partner_earnings: Decimal
    currency: str


class ManualAssignment(BaseModel):
    partner_id: UUID


class CancelRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=500)


class DispatchOptions(BaseModel):
    radius_meters: int | None = Field(default=None, ge=250, le=50000)


class AckResponse(BaseModel):
    acknowledged: bool


class StatusTransition(BaseModel):
    state: str
    verification_code: Code | None = None
    note: str | None = Field(default=None, max_length=500)


class TrackingLinkResponse(BaseModel):
    token: str
    expires_at: datetime


class TrackingSnapshot(BaseModel):
    request_id: UUID
    state: str
    latitude: Decimal | None
    longitude: Decimal | None
    last_updated_at: datetime | None
    estimated_arrival_minutes: int | None


class OutboxEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    request_id: UUID
    event_type: str
    payload: dict
    created_at: datetime


class SettlementCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)


class SettlementReview(BaseModel):
    action: Literal["APPROVE", "REJECT", "PAID"]
    payout_reference: str | None = Field(default=None, min_length=1, max_length=160)
    reason: str | None = Field(default=None, max_length=500)

    @field_validator("payout_reference")
    @classmethod
    def payout_reference_required_on_paid(cls, value: str | None, info):
        # The route checks this after validation because action is validated separately.
        return value.strip() if value else None


class SettlementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    partner_id: UUID
    amount: Decimal
    currency: str
    status: str
    requested_at: datetime
    reviewed_at: datetime | None
    reviewed_by: str | None
    payout_reference: str | None
    rejection_reason: str | None


class WalletTransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    request_id: UUID | None
    settlement_id: UUID | None
    kind: str
    amount: Decimal
    currency: str
    description: str
    created_at: datetime


class WalletResponse(BaseModel):
    partner_id: UUID
    currency: str
    balance: Decimal
    reserved: Decimal
    available: Decimal
    transactions: list[WalletTransactionResponse]
    settlements: list[SettlementResponse]


class AdminRegisterRequest(BaseModel):
    email: str = Field(min_length=6, max_length=254)
    display_name: str = Field(min_length=2, max_length=100)
    workspace_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return _normalize_auth_email(value)

    @field_validator("display_name", "workspace_name")
    @classmethod
    def trim_account_names(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Enter at least two characters")
        return normalized


class AdminLoginRequest(BaseModel):
    email: str = Field(min_length=6, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return _normalize_auth_email(value)


class AdminAuthResponse(BaseModel):
    token_type: str = "bearer"
    access_token: str
    expires_at: datetime
    admin_id: UUID
    tenant_id: UUID
    display_name: str
    email: str
    workspace_name: str


class PartnerApplicationRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=150)
    mobile: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=8, max_length=72)
    vehicle_type: VehicleType
    max_weight_kg: Decimal = Field(default=Decimal("20"), gt=0, le=Decimal("500"), max_digits=8, decimal_places=2)

    @field_validator("display_name")
    @classmethod
    def normalize_partner_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Enter your full name")
        return value

    @field_validator("mobile")
    @classmethod
    def normalize_partner_mobile(cls, value: str) -> str:
        return _normalize_partner_mobile(value)


class PartnerLoginRequest(BaseModel):
    mobile: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=1, max_length=72)

    @field_validator("mobile")
    @classmethod
    def normalize_partner_mobile(cls, value: str) -> str:
        return _normalize_partner_mobile(value)


class PartnerAuthResponse(BaseModel):
    token_type: str = "bearer"
    access_token: str
    expires_at: datetime
    partner_id: UUID
    display_name: str
    mobile: str
    verification_status: str
