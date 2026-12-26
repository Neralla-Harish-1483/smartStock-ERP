from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import func, select
from app.databasemodels.pharmacy import Batch, Medicine
from app.databasemodels.pharmacy_sales import Counter, Reviewer, SaleEvent, Ticket
from app.db_models import TUsers, TStoreOrders, TStoreOrderItems, TProducts, TStoreProductDetails
from app.services.pharmacy import branch, find, lock_branch, require, today, units, eligible, movement, sync
from app.services.pharmacy_racks import placement_map, quantities, relocate
from app.services.store_orders_service import _money, get_owner_store


def reviewer(db, sid, uid):
    return db.scalar(branch(Reviewer, sid).where(
        Reviewer.user_id == uid, Reviewer.active.is_(True), Reviewer.valid_until >= today()))


def admin(user):
    return user.role_id in (1, 2)


def authorize(db, store, user, form):
    if not admin(user):
        raise HTTPException(403, "Administrator access required.")
    lock_branch(db, store.store_id)
    target = db.scalar(select(TUsers).where(
        func.lower(TUsers.username) == form.username.lower(), TUsers.status.is_(True),
        TUsers.isactive.is_(True), TUsers.is_deleted.is_(False)))
    require(target and target.userid != user.userid, "Select another active account.")
    from app.services.workforce_access import operation_store
    operation_store(db, store.store_code, target, "review")
    require(form.valid_until >= today(), "The registration has expired.")
    record = db.scalar(branch(Reviewer, store.store_id).where(Reviewer.user_id == target.userid))
    if not record:
        record = Reviewer(store_id=store.store_id, created_by=user.userid, user_id=target.userid)
        db.add(record)
    record.valid_until = form.valid_until
    record.registration = form.registration
    record.active = True
    event(db, store.store_id, user.userid, "GRANT_REVIEW",
          note=f"User {target.userid}, {form.registration}, through {form.valid_until}")
    return {"saved": True}


def revoke(db, store, user, key):
    if not admin(user):
        raise HTTPException(403, "Administrator access required.")
    lock_branch(db, store.store_id)
    record = find(db, Reviewer, store.store_id, key)
    record.active = False
    event(db, store.store_id, user.userid, "REVOKE_REVIEW", note=f"User {record.user_id}")
    return {"saved": True}


def can_discount(user):
    return admin(user) or user.role_master.role_name.upper().replace("_", " ") in {
        "STORE OWNER", "SHOP OWNER"}


def event(db, sid, uid, action, ticket=None, counter=None, amount=0, method=None, note=None):
    db.add(SaleEvent(store_id=sid, created_by=uid, action=action,
                     ticket_id=ticket.id if ticket else None, counter_id=counter.id if counter else None,
                     amount=amount, method=method, note=note))


def counter_for(db, sid, uid):
    return db.scalar(branch(Counter, sid).where(Counter.created_by == uid, Counter.closed_at.is_(None)))


def expected(db, counter):
    cash = db.scalar(select(func.sum(SaleEvent.amount)).where(
        SaleEvent.counter_id == counter.id, SaleEvent.method == "CASH"))
    return counter.opening + (cash or 0)


def register(db, store, user, form):
    sid, uid = store.store_id, user.userid
    lock_branch(db, sid)
    counter = counter_for(db, sid, uid)
    if form.action == "OPEN":
        require(not counter, "Your cash counter is already open.")
        counter = Counter(store_id=sid, created_by=uid, opening=form.amount)
        db.add(counter)
        db.flush()
    else:
        require(counter, "Open a counter first.")
        counter.closing = form.amount
        counter.expected = expected(db, counter)
        counter.closed_at = datetime.now(timezone.utc)
    event(db, sid, uid, form.action, counter=counter, amount=form.amount)
    return {"expected": counter.expected, "counted": counter.closing}


def catalog_item(db, sid, med, online):
    detail = db.scalar(branch(TStoreProductDetails, sid).join(
        TProducts, TProducts.product_id == TStoreProductDetails.product_id
    ).where(TStoreProductDetails.product_id == med.product_id, TProducts.status == "active",
            TProducts.is_deleted.is_(False), TStoreProductDetails.is_active.is_(True),
            TStoreProductDetails.is_deleted.is_(False)))
    require(detail and (not online or detail.available_online), "Medicine is unavailable.")
    require(detail.tax_inclusive and detail.selling_price > 0 and detail.selling_price <= detail.mrp,
            "Check medicine pricing before billing.")
    return dict(medicine_id=med.id, product_id=med.product_id, name=detail.product_name,
                strength=med.strength, generic=med.generic_name, manufacturer=med.manufacturer,
                composition=med.composition, form=med.dosage_form, hsn=med.hsn, unit=detail.unit,
                price=str(detail.selling_price), tax=str(detail.gst_percentage),
                prescription=med.prescription)


def lots(db, sid, line):
    query = branch(Batch, sid).where(Batch.medicine_id == line["medicine_id"], Batch.quantity > 0)
    if line["batch_id"]:
        query = query.where(Batch.id == line["batch_id"])
    remaining = line["units"]
    day = today()
    for batch in db.scalars(query.order_by(Batch.expires, Batch.id)):
        if not eligible(batch, day):
            continue
        count = min(remaining, batch.quantity)
        yield batch, count
        remaining -= count
        if not remaining:
            return
    raise HTTPException(409, "Insufficient eligible stock for " + line["name"] + ".")


def submit(db, store, actor, form, image, mime, online=False):
    sid = store.store_id
    lock_branch(db, sid)
    uid = actor.customer_id if online else actor.userid
    previous = db.scalar(branch(Ticket, sid).where(Ticket.request_key == str(form.request_key)))
    if previous:
        require(previous.created_by == uid and bool(previous.customer_id) == online,
                "Invalid request reference.")
        return {"id": previous.id, "status": previous.status}
    require((form.channel != "POS") == online, "Incorrect order channel.")
    if online:
        require(store.accept_online_orders, "Online ordering is disabled.")
        require(store.delivery_available and form.address if form.channel == "DELIVERY"
                else store.pickup_available, "Check fulfillment availability and address.")
    lines, seen = [], set()
    subtotal = Decimal(0)
    for entry in form.lines:
        require(not online or entry.batch_id is None, "Batch selection is restricted to staff.")
        require(entry.medicine_id not in seen, "Combine duplicate medicines.")
        seen.add(entry.medicine_id)
        med = find(db, Medicine, sid, entry.medicine_id)
        line = catalog_item(db, sid, med, online)
        line.update(units=units(med, entry), batch_id=entry.batch_id)
        list(lots(db, sid, line))
        subtotal += Decimal(line["price"]) * line["units"]
        lines.append(line)
    require(0 < subtotal < Decimal("10000000000"), "Check the order amount.")
    if online:
        require(subtotal >= (store.minimum_order or 0), "Order is below the branch minimum.")
    needs_review = any(line["prescription"] for line in lines)
    require(not needs_review or image, "Upload a prescription for this order.")
    require(not image or (online or form.mobile), "Enter customer contact details for review.")
    fee = Decimal(0)
    if form.channel == "DELIVERY" and not (store.free_delivery_above and subtotal >= store.free_delivery_above):
        fee = store.delivery_charge or Decimal(0)
    require(0 <= fee and subtotal + fee < Decimal("10000000000"), "Invalid delivery charge.")
    ticket = Ticket(store_id=sid, created_by=uid, customer_id=uid if online else None,
                    request_key=str(form.request_key), name=form.name,
                    mobile=actor.mobile if online else form.mobile, lines=lines,
                    address=form.address if form.channel == "DELIVERY" else None,
                    channel=form.channel, fee=fee, image=image, mime=mime,
                    status="REVIEW" if image else "READY")
    db.add(ticket)
    db.flush()
    event(db, sid, uid, "ONLINE_REQUEST" if online else "HOLD", ticket)
    return {"id": ticket.id, "status": ticket.status}


def review(db, store, user, key, form):
    sid, uid = store.store_id, user.userid
    lock_branch(db, sid)
    if not reviewer(db, sid, uid):
        raise HTTPException(403, "A current pharmacy reviewer assignment is required.")
    ticket = find(db, Ticket, sid, key)
    require(ticket.status == "REVIEW" and ticket.mime, "This order is not awaiting review.")
    require(db.scalar(branch(SaleEvent, sid).where(
        SaleEvent.ticket_id == key, SaleEvent.created_by == uid, SaleEvent.action == "VIEW_RX")),
        "Open and check the prescription first.")
    if form.decision == "APPROVE":
        require(form.valid_until and form.valid_until >= today(), "Enter a valid approval end date.")
        ticket.valid_until = form.valid_until
        ticket.status = "APPROVED"
    else:
        ticket.status = "REJECTED"
    ticket.reviewer_id = uid
    ticket.review_note = form.note
    event(db, sid, uid, ticket.status, ticket, note=form.note)
    return {"status": ticket.status}


def dispense(db, sid, uid, line, placements, reference):
    used = []
    for batch, count in lots(db, sid, line):
        remaining = count
        balances = quantities(batch, placements.get(batch.id, []))
        for source, balance in balances.items():
            if not remaining:
                break
            take = min(remaining, balance)
            if not take:
                continue
            relocate(db, sid, uid, batch, source, None, take, reference, "DISPENSE")
            batch.quantity -= take
            remaining -= take
            movement(db, batch, uid, "DISPENSE", -take, reference)
            used.append(dict(number=batch.number, batch_id=batch.id, bin_id=source,
                             expires=batch.expires.isoformat(), units=take))
    return used


def settle(db, store, user, key, form, contract=None):
    sid, uid = store.store_id, user.userid
    lock_branch(db, sid)
    ticket = find(db, Ticket, sid, key)
    require(ticket.status in ("READY", "APPROVED") and not ticket.order_id,
            "Order must be ready and unpaid.")
    counter = counter_for(db, sid, uid)
    require(counter, "Open a counter first.")
    require(not form.discount or can_discount(user), "Owner permission is required for discounts.")
    require(form.method != "CREDIT" or (can_discount(user) and ticket.mobile),
            "Credit requires owner permission and a customer mobile.")
    if ticket.mime or any(row["prescription"] for row in ticket.lines):
        require(ticket.status == "APPROVED" and ticket.valid_until >= today()
                and reviewer(db, sid, ticket.reviewer_id), "Current pharmacist approval required.")
    for line in ticket.lines:
        med = find(db, Medicine, sid, line["medicine_id"])
        current = catalog_item(db, sid, med, bool(ticket.customer_id))
        require(all(line[k] == v for k, v in current.items()),
                "Medicine or pricing changed. Cancel and submit a new order.")
    lines_to_bill = [dict(line, price=(contract or {}).get(str(line["medicine_id"]), line["price"]))
                     for line in ticket.lines]
    subtotal = sum(Decimal(line["price"]) * line["units"] for line in lines_to_bill)
    require(form.discount <= subtotal, "Discount exceeds the subtotal.")
    total = subtotal - form.discount + ticket.fee
    paid = form.method != "CREDIT"
    order = TStoreOrders(store_id=sid, customer_id=ticket.customer_id,
        order_number=f"RX-{sid}-{uuid4().hex[:20].upper()}",
        order_source="CUSTOMER" if ticket.customer_id else "POS",
        customer_name=ticket.name, customer_mobile=ticket.mobile or None,
        status="COMPLETED", payment_method=form.method, payment_status="PAID" if paid else "UNPAID",
        paid_date=datetime.now(timezone.utc) if paid else None, created_by=uid,
        fulfillment_type="DELIVERY" if ticket.channel == "DELIVERY" else "PICKUP",
        delivery_address=ticket.address, delivery_fee=ticket.fee,
        subtotal=subtotal, discount_amount=form.discount, tax_amount=0, total_amount=total)
    db.add(order)
    db.flush()
    placements = placement_map(db, sid)
    lines = []
    tax = allocated = cumulative = Decimal(0)
    for row in lines_to_bill:
        line_sum = Decimal(row["price"]) * row["units"]
        cumulative += line_sum
        new_allocated = _money(form.discount * cumulative / subtotal)
        net = line_sum - (new_allocated - allocated)
        allocated = new_allocated
        rate = Decimal(row["tax"])
        included = _money(net * rate / (100 + rate))
        tax += included
        batches = dispense(db, sid, uid, row, placements, order.order_number)
        lines.append(dict(**row, total=str(net), tax_amount=str(included), batches=batches))
        db.add(TStoreOrderItems(order_id=order.order_id, product_id=row["product_id"],
               product_name=row["name"], quantity=row["units"], unit_price=Decimal(row["price"]),
               gst_percentage=rate, line_total=net))
    order.tax_amount = tax
    sync(db, sid, {item["product_id"] for item in lines})
    ticket.order_id = order.order_id
    ticket.status = "COMPLETED" if paid else "CREDIT"
    ticket.invoice = dict(number=order.order_number, date=today().isoformat(), lines=lines,
                          subtotal=str(subtotal), discount=str(form.discount), fee=str(ticket.fee),
                          total=str(total), tax=str(tax), method=form.method)
    event(db, sid, uid, "SALE", ticket, counter, total, form.method)
    return ticket.invoice


def change(db, store, user, key, action, note, method=None):
    sid, uid = store.store_id, user.userid
    lock_branch(db, sid)
    ticket = find(db, Ticket, sid, key)
    if action == "cancel":
        require(ticket.status in ("READY", "REVIEW", "APPROVED"), "Cannot cancel this order.")
        ticket.status = "CANCELLED"
        event(db, sid, uid, "CANCEL", ticket, note=note)
    else:
        counter = counter_for(db, sid, uid)
        require(counter and ticket.order_id, "Open a counter and select an invoice.")
        order = db.get(TStoreOrders, ticket.order_id)
        require(order.store_id == sid, "Invalid branch.")
        if action == "collect":
            require(ticket.status == "CREDIT" and method in ("CASH", "UPI", "CARD"), "Invalid collection.")
            order.payment_status = "PAID"
            order.paid_date = datetime.now(timezone.utc)
            order.payment_method = method
            ticket.status = "COMPLETED"
            ticket.invoice = dict(ticket.invoice, collected=method)
            event(db, sid, uid, "COLLECT", ticket, counter, order.total_amount, method)
        else:
            require(action == "refund" and ticket.status == "COMPLETED" and can_discount(user),
                    "Only a paid invoice can be returned by an owner.")
            order.status = ticket.status = "REFUNDED"
            order.payment_status = "REFUNDED"
            ticket.invoice = dict(ticket.invoice, returned=today().isoformat())
            event(db, sid, uid, "REFUND", ticket, counter, -order.total_amount, order.payment_method, note)
            # Returned items are documented on the invoice and never become saleable stock.
    return {"status": ticket.status}


def serialize(ticket, staff=False):
    result = dict(id=ticket.id, created_at=ticket.created_at, name=ticket.name, status=ticket.status,
                  channel=ticket.channel, lines=ticket.lines, fee=ticket.fee, invoice=ticket.invoice,
                  has_rx=bool(ticket.mime), valid_until=ticket.valid_until)
    if staff:
        result.update(mobile=ticket.mobile, address=ticket.address)
    return result
