from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import func, or_, select
from app.databasemodels.pharmacy import Medicine, Supplier, Purchase, Batch, Movement
from app.databasemodels.pharmacy_categories import PharmacyCategory
from sqlalchemy import select
from app.db_models import TStoreProducts, TStoreProductDetails, TStores
from app.models.store_orders import StoreProductCreateRequest


def today():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()


def require(condition, detail):
    if not condition:
        raise HTTPException(422, detail)


def branch(model, sid):
    return select(model).where(model.store_id == sid)


def find(db, model, sid, key):
    row = db.scalar(branch(model, sid).where(model.id == key))
    if row is None:
        raise HTTPException(404, "Record not found in this pharmacy.")
    return row


def lock_branch(db, sid):
    # Serialize receipt, lot-state and quantity changes within a branch.
    db.execute(select(TStores.store_id).where(TStores.store_id == sid).with_for_update())


def units(med, item):
    count = item.quantity * {"unit": 1, "strip": med.units_per_strip,
                             "box": med.units_per_strip * med.strips_per_box}[item.pack]
    require(count <= 999999999, "Quantity exceeds the inventory limit.")
    return count


def eligible(batch, day):
    return batch.state == "ACTIVE" and batch.expires > day


def stock_by_product(db, sid):
    day = today()
    medicines = {m.id: m for m in db.scalars(branch(Medicine, sid))}
    totals = {m.product_id: dict(available=0, quantity=0, cost=Decimal(0), expired=0,
                                 expiring=0, blocked=0, medicine=m) for m in medicines.values()}
    for batch in db.scalars(branch(Batch, sid).where(Batch.quantity > 0)):
        med = medicines[batch.medicine_id]
        row = totals[med.product_id]
        row["quantity"] += batch.quantity
        row["cost"] += batch.quantity * batch.unit_cost
        if eligible(batch, day):
            row["available"] += batch.quantity
            row["expiring"] += int((batch.expires - day).days <= med.alert_days)
        elif batch.expires <= day:
            row["expired"] += 1
        else:
            row["blocked"] += 1
    return totals


def sync(db, sid, product_ids):
    db.flush()
    totals = stock_by_product(db, sid)
    for pid in sorted(product_ids):
        inv = db.scalars(branch(TStoreProducts, sid).where(
            TStoreProducts.product_id == pid).with_for_update()).one()
        detail = db.scalars(branch(TStoreProductDetails, sid).where(
            TStoreProductDetails.product_id == pid)).one()
        row = totals[pid]
        require(row["quantity"] <= 999999999, "Stock exceeds the inventory limit.")
        inv.stock_quantity = row["quantity"]
        inv.available_quantity = row["available"]
        detail.purchase_price = (row["cost"] / row["quantity"]).quantize(Decimal("0.01")) if row["quantity"] else 0


def pharmacy_categories(db, sid):
    rows = db.execute(select(PharmacyCategory, func.count(Medicine.id))
        .outerjoin(Medicine, (Medicine.store_id == PharmacyCategory.store_id) &
                   (Medicine.pharmacy_category_id == PharmacyCategory.id))
        .where(PharmacyCategory.store_id == sid)
        .group_by(PharmacyCategory.id).order_by(PharmacyCategory.name)).all()
    return [dict(id=category.id,name=category.name,medicine_count=count)
            for category,count in rows]


def create_pharmacy_category(db, store, user, form):
    from sqlalchemy import func
    from app.db_models import TStoreCategories
    name = form.name.strip()
    require(not db.scalar(select(PharmacyCategory.id).where(
        PharmacyCategory.store_id==store.store_id,
        func.lower(PharmacyCategory.name)==name.lower())), "This pharmacy category already exists.")
    shared = TStoreCategories(store_id=store.store_id,category_name=name,
        description="Pharmacy medicine category",is_active=True,is_deleted=False,created_by=user.userid)
    db.add(shared)
    db.flush()
    category = PharmacyCategory(store_id=store.store_id,created_by=user.userid,
                                name=name,store_category_id=shared.store_category_id)
    db.add(category)
    db.flush()
    return dict(id=category.id,name=category.name)


def create_medicine(db, store, user, form):
    from app.services.store_orders_service import create_owner_product, initialize_store_catalog
    initialize_store_catalog(store, db)
    lock_branch(db, store.store_id)
    require(form.selling_price <= form.mrp, "Selling price cannot exceed MRP.")
    require(form.minimum_stock <= form.reorder_level, "Reorder level must cover minimum stock.")
    category = find(db, PharmacyCategory, store.store_id, form.category_id)
    fields = set(StoreProductCreateRequest.model_fields) & set(type(form).model_fields)
    product_data = form.model_dump(include=fields)
    product_data["category_id"] = category.store_category_id
    product = StoreProductCreateRequest(**product_data, tax_inclusive=True)
    result = create_owner_product(store, product, user, db, commit=False)
    medicine_data = form.model_dump(exclude=fields)
    medicine_data["pharmacy_category_id"] = category.id
    db.add(Medicine(store_id=store.store_id, created_by=user.userid,
                    product_id=result["product_id"], **medicine_data))


def update_medicine(db, store, user, key, form):
    from app.services.store_orders_service import _get_store_product
    lock_branch(db, store.store_id)
    med = find(db, Medicine, store.store_id, key)
    _, inv, details = _get_store_product(store, med.product_id, db)
    require(form.selling_price <= form.mrp, "Selling price cannot exceed MRP.")
    require(form.minimum_stock <= form.reorder_level, "Reorder level must cover minimum stock.")
    require((form.unit, form.units_per_strip, form.strips_per_box) ==
            (details.unit, med.units_per_strip, med.strips_per_box),
            "Create a separate medicine for a different pack size.")
    if db.scalar(branch(Batch, store.store_id).where(Batch.medicine_id == key)):
        require(all(getattr(med, field) == getattr(form, field) for field in
                    ("generic_name", "manufacturer", "strength", "composition", "dosage_form"))
                and details.product_name == form.product_name,
                "Received stock cannot be relabelled. Create a separate medicine for this variant.")
    category = find(db, PharmacyCategory, store.store_id, form.category_id)
    duplicate = db.scalar(branch(TStoreProductDetails, store.store_id).where(
        TStoreProductDetails.product_id != med.product_id, TStoreProductDetails.is_deleted.is_(False),
        or_(func.lower(TStoreProductDetails.product_name) == form.product_name.lower(),
            TStoreProductDetails.barcode == form.barcode if form.barcode else False)))
    require(not duplicate, "Name or barcode is already in use.")
    for field, value in form.model_dump().items():
        if field == "category_id":
            med.pharmacy_category_id = category.id
            details.store_category_id = category.store_category_id
        elif field == "reorder_level":
            inv.reorder_level = value
        elif hasattr(Medicine, field):
            setattr(med, field, value)
        else:
            setattr(details, field, value)
    details.modified_by = user.userid


def order(db, sid, uid, form):
    find(db, Supplier, sid, form.supplier_id)
    lines = []
    seen = set()
    for line in form.lines:
        med = find(db, Medicine, sid, line.medicine_id)
        require(med.id not in seen, "Combine duplicate medicines on one order line.")
        seen.add(med.id)
        lines.append(dict(**line.model_dump(mode="json"), units=units(med, line)))
    db.add(Purchase(store_id=sid, created_by=uid, reference=form.reference.upper(),
                    supplier_id=form.supplier_id, lines=lines))


def movement(db, batch, uid, action, delta, reason, temperature=None):
    db.add(Movement(store_id=batch.store_id, created_by=uid, batch_id=batch.id,
                    action=action, delta=delta, balance=batch.quantity,
                    reason=reason, temperature=temperature))


def receive(db, sid, uid, key, form):
    lock_branch(db, sid)
    po = find(db, Purchase, sid, key)
    require(not po.cancelled, "This purchase was cancelled.")
    duplicate = db.scalar(branch(Batch, sid).join(Purchase).where(
        Purchase.supplier_id == po.supplier_id, Batch.invoice == form.invoice))
    require(not duplicate, "This supplier invoice has already been received.")
    lines = {item["medicine_id"]: item for item in po.lines}
    remaining = {mid: item["units"] for mid, item in lines.items()}
    for previous in db.scalars(branch(Batch, sid).where(Batch.purchase_id == key)):
        remaining[previous.medicine_id] -= previous.received
    products = set()
    day = today()
    for item in form.batches:
        med = find(db, Medicine, sid, item.medicine_id)
        count = units(med, item)
        require(remaining.get(med.id, 0) >= count, "Receipt exceeds the outstanding order.")
        remaining[med.id] -= count
        require(item.manufactured <= day < item.expires, "Check manufacture and expiry dates.")
        prior = db.scalars(branch(Batch, sid).where(
            Batch.medicine_id == med.id, Batch.number == item.number)).all()
        for other in prior:
            require(other.manufactured == item.manufactured and other.expires == item.expires,
                    "Dates conflict with an existing batch.")
            require(other.state != "RECALLED", "This lot has been recalled.")
            require(other.state != "QUARANTINED" or item.quarantine,
                    "Receive this lot in quarantine while its existing stock is on hold.")
            if item.quarantine and other.state == "ACTIVE":
                other.state = "QUARANTINED"
                movement(db, other, uid, "QUARANTINE", 0, "Held with invoice " + form.invoice)
        batch = Batch(store_id=sid, created_by=uid, medicine_id=med.id,
                      purchase_id=key, invoice=form.invoice, number=item.number,
                      manufactured=item.manufactured, expires=item.expires,
                      quantity=count, received=count, unit_cost=Decimal(lines[med.id]["unit_cost"]),
                      state="QUARANTINED" if item.quarantine else "ACTIVE")
        db.add(batch)
        db.flush()
        movement(db, batch, uid, "RECEIVE", count, form.invoice)
        products.add(med.product_id)
    sync(db, sid, products)


def adjust(db, sid, uid, key, form):
    lock_branch(db, sid)
    batch = find(db, Batch, sid, key)
    med = find(db, Medicine, sid, batch.medicine_id)
    action = form.action
    require((action == "TEMPERATURE") == (form.temperature is not None), "Check temperature reading.")
    if action in ("DAMAGE", "RETURN"):
        require(0 < form.quantity <= batch.quantity, "Enter a positive quantity within stock on hand.")
        from app.services.pharmacy_racks import relocate
        relocate(db, sid, uid, batch, form.source_id, None, form.quantity, form.reason, action)
        batch.quantity -= form.quantity
        movement(db, batch, uid, action, -form.quantity, form.reason)
    else:
        require(form.quantity == 0, "This operation cannot change quantity.")
        if action == "TEMPERATURE":
            movement(db, batch, uid, action, 0, form.reason, form.temperature)
        else:
            lots = db.scalars(branch(Batch, sid).where(
                Batch.medicine_id == med.id, Batch.number == batch.number)).all()
            if action == "RELEASE":
                require(all(lot.state == "QUARANTINED" for lot in lots),
                        "Only quarantined stock can be released.")
            for lot in lots:
                require(lot.state != "RECALLED", "A recall cannot be reversed.")
                if action == "RELEASE":
                    require(lot.expires > today(), "Expired stock cannot be released.")
                lot.state = {"RELEASE": "ACTIVE", "RECALL": "RECALLED", "QUARANTINE": "QUARANTINED"}[action]
                movement(db, lot, uid, action, 0, form.reason)
    sync(db, sid, {med.product_id})


def snapshot(db, sid):
    from app.services.pharmacy_racks import placement_map, quantities, Location
    paths = {loc.id: loc.path for loc in db.scalars(branch(Location, sid))}
    places = placement_map(db, sid)
    day = today()
    totals = stock_by_product(db, sid)
    from app.databasemodels.pharmacy_categories import PharmacyCategory
    categories = {c.id:c for c in db.scalars(branch(PharmacyCategory,sid))}
    products = []
    for detail, inv in db.query(TStoreProductDetails, TStoreProducts).join(
        TStoreProducts, (TStoreProductDetails.store_id == TStoreProducts.store_id) &
        (TStoreProductDetails.product_id == TStoreProducts.product_id)
    ).filter(TStoreProductDetails.store_id == sid):
        if detail.product_id not in totals:
            continue
        row = totals[detail.product_id].copy()
        med = row.pop("medicine")
        products.append(dict(**row, id=med.id, product_id=med.product_id, product_name=detail.product_name,
                             barcode=detail.barcode, unit=detail.unit, selling_price=detail.selling_price,
                             mrp=detail.mrp, reorder_level=inv.reorder_level, generic_name=med.generic_name,
                             manufacturer=med.manufacturer, composition=med.composition, strength=med.strength,
                             dosage_form=med.dosage_form, hsn=med.hsn, storage=med.storage,
                             prescription=med.prescription, units_per_strip=med.units_per_strip,
                             strips_per_box=med.strips_per_box, alert_days=med.alert_days,
                             minimum_stock=med.minimum_stock, available_online=detail.available_online,
                             gst_percentage=detail.gst_percentage,
                             category_id=med.pharmacy_category_id,
                             category_name=categories[med.pharmacy_category_id].name))
    batches = []
    received = {}
    for batch in db.scalars(branch(Batch, sid).order_by(Batch.expires, Batch.id)):
        pair = batch.purchase_id, batch.medicine_id
        received[pair] = received.get(pair, 0) + batch.received
        sources = [dict(id=key, path=paths[key] if key else "Unassigned", quantity=qty)
                   for key, qty in quantities(batch, places.get(batch.id, [])).items() if qty]
        batches.append(dict(id=batch.id, sources=sources, medicine_id=batch.medicine_id, purchase_id=batch.purchase_id,
                            number=batch.number, invoice=batch.invoice, expires=batch.expires,
                            manufactured=batch.manufactured, unit_cost=batch.unit_cost,
                            quantity=batch.quantity, received=batch.received, created_at=batch.created_at,
                            eligible=eligible(batch, day) and batch.quantity > 0,
                            state=batch.state, days_left=(batch.expires - day).days))
    orders = []
    for po in db.scalars(branch(Purchase, sid).order_by(Purchase.id.desc())):
        lines = [dict(**line, received=received.get((po.id,line["medicine_id"]),0)) for line in po.lines]
        orders.append(dict(id=po.id, reference=po.reference, supplier_id=po.supplier_id, lines=lines,
                           created_at=po.created_at, cancelled=po.cancelled,
                           total=sum(Decimal(line["unit_cost"]) * line["units"] for line in lines)))
    return dict(medicines=products, categories=pharmacy_categories(db,sid),
                purchases=orders, batches=batches,
                suppliers=db.scalars(branch(Supplier, sid).order_by(Supplier.name)).all(),
                movements=db.scalars(branch(Movement, sid).order_by(Movement.id.desc()).limit(200)).all())
