from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import Principal, require_roles
from app.models import DeliveryPricingRule
from app.schemas import PricingRuleCreate, QuoteRequest, QuoteResponse
from app.services.delivery import calculate_quote

router = APIRouter(tags=["pricing"])


@router.post("/pricing-rules", status_code=status.HTTP_201_CREATED, response_model=dict)
def create_pricing_rule(
    body: PricingRuleCreate,
    principal: Principal = Depends(require_roles("delivery_admin", "bizverse_service")),
    db: Session = Depends(get_db),
) -> dict:
    rule = DeliveryPricingRule(tenant_id=principal.tenant_id, **body.model_dump())
    db.add(rule)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Pricing version already exists for this zone and vehicle") from exc
    db.refresh(rule)
    return {"id": rule.id, **body.model_dump()}


@router.post("/quotes", response_model=QuoteResponse)
def quote_delivery(
    body: QuoteRequest,
    principal: Principal = Depends(require_roles("delivery_admin", "bizverse_service")),
    db: Session = Depends(get_db),
) -> QuoteResponse:
    _, quote = calculate_quote(db, principal.tenant_id, body)
    return quote
