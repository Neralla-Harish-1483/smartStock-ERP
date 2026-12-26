from typing import Literal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.db_models import TStores
from app.env import get_db
from app.routes.pharmacy import context
from app.routes.store_orders import get_authenticated_store_customer
from app.models.pharmacy_sales import Basket, Payment, Reason, Register, Review, ReviewerAssignment
from app.services import pharmacy_sales as sales
from app.services.pharmacy import branch, find, require
from app.services.store_orders_service import _is_pharmacy
from app.databasemodels.pharmacy_sales import Ticket, Counter

router = APIRouter(tags=["Pharmacy orders"])
staff = "/stores/{store_code}/pharmacy/sales"
shop = "/public/stores/{store_code}/pharmacy/requests"


def customer_context(store_code: str, customer=Depends(get_authenticated_store_customer),
                     db: Session = Depends(get_db)):
    store = db.query(TStores).filter_by(store_code=store_code, is_active=True,
                                       visible_to_customers=True, is_deleted=False).first()
    if not store or not _is_pharmacy(store, db):
        raise HTTPException(404, "Pharmacy not found.")
    return db, store, customer


def commit(ctx, operation, *args):
    db, store, actor = ctx
    try:
        result = operation(db, store, actor, *args)
        db.commit()
        return result
    except Exception:
        db.rollback()
        raise


def parse(basket: str = Form(...), prescription: UploadFile | None = File(default=None)):
    try:
        form = Basket.model_validate_json(basket)
    except ValidationError as exc:
        raise HTTPException(422, "Check customer, mobile, medicine and positive whole quantities.") from exc
    image = mime = None
    if prescription is not None:
        image = prescription.file.read(5 * 1024 * 1024 + 1)
        require(len(image) <= 5 * 1024 * 1024, "Prescription must be at most 5 MB.")
        if image.startswith(b"\xff\xd8\xff") and image.endswith(b"\xff\xd9"):
            mime = "image/jpeg"
        elif image.startswith(b"\x89PNG\r\n\x1a\n") and image.endswith(b"IEND\xaeB\x60\x82"):
            mime = "image/png"
        else:
            raise HTTPException(422, "Use a JPEG or PNG prescription.")
    return form, image, mime


@router.post(shop)
def order(ctx=Depends(customer_context), payload=Depends(parse)):
    return commit(ctx, sales.submit, *payload, True)


@router.get(shop)
def history(response: Response, ctx=Depends(customer_context)):
    db, store, customer = ctx
    response.headers["Cache-Control"] = "no-store"
    query = branch(Ticket, store.store_id).where(Ticket.customer_id == customer.customer_id)
    rows = [sales.serialize(t) for t in db.scalars(query.order_by(Ticket.id.desc()))]
    if any(row['channel']=='DELIVERY' and row['status']=='COMPLETED' for row in rows):
        from app.routes.pharmacy_operations import latest
        events = latest(db,store.store_id)
        for row in rows:
            event = events.get(row["id"])
            if event and row["status"]=="COMPLETED":
                row["delivery"] = {k:event.details.get(k) for k in ("action","carrier","tracking")}
    return rows


@router.get(staff)
def queue(response: Response, ctx=Depends(context)):
    db, store, user = ctx
    response.headers["Cache-Control"] = "no-store"
    sid = store.store_id
    counter = sales.counter_for(db, sid, user.userid)
    last = db.scalar(branch(Counter, sid).where(Counter.created_by == user.userid,
                     Counter.closed_at.is_not(None)).order_by(Counter.id.desc()))
    reviewers = []
    if sales.admin(user):
        reviewers = [dict(id=r.id, user_id=r.user_id, registration=r.registration,
                          valid_until=r.valid_until) for r in db.scalars(
                          branch(sales.Reviewer, sid).where(sales.Reviewer.active.is_(True)))]
    return dict(admin=sales.admin(user), reviewers=reviewers, reviewer=bool(sales.reviewer(db, sid, user.userid)), discount=sales.can_discount(user),
                counter=None if not counter else dict(opening=counter.opening, expected=sales.expected(db, counter)),
                last_close=None if not last else dict(counted=last.closing, expected=last.expected),
                tickets=[sales.serialize(t, True) for t in db.scalars(branch(Ticket, sid).order_by(Ticket.id.desc()))])


@router.post(staff)
def hold(ctx=Depends(context), payload=Depends(parse)):
    return commit(ctx, sales.submit, *payload)


@router.post(staff + "/reviewers")
def assign_reviewer(form: ReviewerAssignment, ctx=Depends(context)):
    return commit(ctx, sales.authorize, form)


@router.post(staff + "/reviewers/{key}/revoke")
def revoke_reviewer(key: int, ctx=Depends(context)):
    return commit(ctx, sales.revoke, key)


@router.post(staff + "/counter")
def counter(form: Register, ctx=Depends(context)):
    return commit(ctx, sales.register, form)


@router.get(staff + "/{key}/image")
def image(key: int, ctx=Depends(context)):
    db, store, user = ctx
    if not sales.reviewer(db, store.store_id, user.userid):
        raise HTTPException(403, "Pharmacist access required.")
    ticket = find(db, Ticket, store.store_id, key)
    require(ticket.status == "REVIEW" and ticket.mime, "No pending prescription.")
    data, mime = ticket.image, ticket.mime
    sales.event(db, store.store_id, user.userid, "VIEW_RX", ticket)
    db.commit()
    return Response(data, media_type=mime, headers={"Cache-Control": "private, no-store",
                    "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox"})


@router.post(staff + "/{key}/review")
def review(key: int, form: Review, ctx=Depends(context)):
    return commit(ctx, sales.review, key, form)


@router.post(staff + "/{key}/pay")
def pay(key: int, form: Payment, ctx=Depends(context)):
    return commit(ctx, sales.settle, key, form)


@router.post(staff + "/{key}/collect")
def collect(key: int, form: Payment, ctx=Depends(context)):
    require(not form.discount, "Discounts cannot be applied after billing.")
    return commit(ctx, sales.change, key, "collect", "", form.method)


@router.post(staff + "/{key}/{action}")
def change(key: int, action: Literal["cancel", "refund"], form: Reason, ctx=Depends(context)):
    return commit(ctx, sales.change, key, action, form.note)
