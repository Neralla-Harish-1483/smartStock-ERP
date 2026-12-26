from sqlalchemy import select
from app.databasemodels.pharmacy import Batch, Medicine, Location, Transfer, Placement
from app.db_models import TProducts, TStoreProductDetails
from app.services.pharmacy import branch, find, lock_branch, require, eligible, today


def add_location(db, sid, uid, form):
    lock_branch(db, sid)
    parent = find(db, Location, sid, form.parent_id) if form.parent_id else None
    kind = {None: "zone", "zone": "rack", "rack": "shelf", "shelf": "bin"}.get(
        parent.kind if parent else None)
    require(kind, "A bin cannot contain other locations.")
    require(kind == "rack" or not (form.shelves or form.bins), "Only racks accept a layout.")
    require(not form.bins or form.shelves, "Choose the number of shelves first.")

    def create(parent, kind, code):
        path = parent.path + "/" + code if parent else code
        location = Location(store_id=sid, created_by=uid, parent_id=parent.id if parent else None,
                            kind=kind, code=code, path=path)
        db.add(location)
        return location

    node = create(parent, kind, form.code.upper())
    if form.shelves:
        db.flush()
        shelves = [create(node, "shelf", f"S{i+1:02d}") for i in range(form.shelves)]
        db.flush()
        for shelf in shelves:
            for index in range(form.bins):
                create(shelf, "bin", f"B{index+1:02d}")


def reposition(db, sid, uid, form):
    lock_branch(db, sid)
    rack = find(db, Location, sid, form.rack_id)
    require(rack.kind == "rack", "Select a rack.")
    other = db.scalar(branch(Location, sid).where(
        Location.parent_id == rack.parent_id, Location.position == form.position,
        Location.id != rack.id))
    if other:
        other.position = rack.position
    rack.position = form.position


def placement_map(db, sid, medicine_id=None):
    query = branch(Placement, sid).where(Placement.quantity > 0)
    if medicine_id is not None:
        query = query.join(Batch, Batch.id == Placement.batch_id).where(
            Batch.store_id == sid, Batch.medicine_id == medicine_id)
    result = {}
    for place in db.scalars(query):
        result.setdefault(place.batch_id, []).append(place)
    return result


def quantities(batch, places):
    bins = {p.bin_id: p.quantity for p in places}
    bins[None] = batch.quantity - sum(bins.values())
    require(bins[None] >= 0, "Assigned stock exceeds the batch balance.")
    return bins


def relocate(db, sid, uid, batch, source, destination, quantity, reason, action):
    for key in (source, destination):
        if key is not None:
            require(find(db, Location, sid, key).kind == "bin", "Choose a bin.")
    places = db.scalars(branch(Placement, sid).where(Placement.batch_id == batch.id)).all()
    balances = quantities(batch, places)
    require(0 < quantity <= balances.get(source, 0), "Insufficient units at the source location.")
    by_bin = {place.bin_id: place for place in places}
    if source is not None:
        by_bin[source].quantity -= quantity
    if destination is not None:
        if destination in by_bin:
            by_bin[destination].quantity += quantity
        else:
            db.add(Placement(store_id=sid, created_by=uid, batch_id=batch.id,
                             bin_id=destination, quantity=quantity))
    db.add(Transfer(store_id=sid, created_by=uid, batch_id=batch.id, action=action,
                    source_id=source, destination_id=destination, quantity=quantity, reason=reason))


def move(db, sid, uid, form):
    lock_branch(db, sid)
    batch = find(db, Batch, sid, form.batch_id)
    require(form.source_id != form.destination_id, "Choose different locations.")
    relocate(db, sid, uid, batch, form.source_id, form.destination_id, form.quantity, form.reason, "MOVE")


def location_snapshot(db, sid, product_id=None):
    from app.services.store_orders_service import _primary_product_image
    locations = db.scalars(branch(Location, sid).order_by(Location.path)).all()
    query = select(Medicine, TStoreProductDetails.product_name, TStoreProductDetails.barcode,
                             TProducts.product_images).join(
        TStoreProductDetails, (TStoreProductDetails.product_id == Medicine.product_id) &
        (TStoreProductDetails.store_id == Medicine.store_id)
    ).join(TProducts, TProducts.product_id == Medicine.product_id).where(
        Medicine.store_id == sid, TStoreProductDetails.is_deleted.is_(False))
    if product_id is not None:
        query = query.where(Medicine.product_id == product_id)
    meds = db.execute(query).all()
    if product_id is not None and not meds:
        return dict(locations=[], medicines=[], stock=[], history=[])
    names = {m.id: name for m, name, _, _ in meds}
    products = [dict(id=m.id, product_id=m.product_id, name=name, generic=m.generic_name,
                     strength=m.strength, manufacturer=m.manufacturer, barcode=barcode,
                     image=_primary_product_image(images), unit=m.dosage_form)
                for m, name, barcode, images in meds]
    ids = {p["id"] for p in products}
    batch_query = branch(Batch, sid)
    if product_id is not None:
        batch_query = batch_query.where(Batch.medicine_id.in_(ids))
    places = placement_map(db, sid, products[0]["id"] if product_id is not None else None)
    day = today()
    rows = []
    batches = db.scalars(batch_query.order_by(Batch.expires, Batch.id)).all()
    for batch in batches:
        if batch.medicine_id not in ids or not batch.quantity:
            continue
        for key, qty in quantities(batch, places.get(batch.id, [])).items():
            if qty:
                rows.append(dict(batch_id=batch.id, medicine_id=batch.medicine_id, bin_id=key,
                                 number=batch.number, invoice=batch.invoice, expires=batch.expires,
                                 state="EXPIRED" if batch.expires <= day else batch.state,
                                 eligible=eligible(batch, day), quantity=qty))
    history = []
    if product_id is None:
        batches_by_id = {b.id: b for b in batches}
        for event in db.scalars(branch(Transfer, sid).order_by(Transfer.id.desc()).limit(200)):
            batch = batches_by_id[event.batch_id]
            history.append(dict(id=event.id, name=names.get(batch.medicine_id), number=batch.number,
                                invoice=batch.invoice, source_id=event.source_id, destination_id=event.destination_id,
                                action=event.action, quantity=event.quantity, reason=event.reason,
                                created_at=event.created_at, created_by=event.created_by))
    return dict(locations=locations, medicines=products, stock=rows, history=history)
