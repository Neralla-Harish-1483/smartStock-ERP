import base64
import calendar
from datetime import date, timedelta
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import select
from app.databasemodels.pharmacy import Supplier, Purchase, Batch, Movement, Medicine
from app.databasemodels.pharmacy_sales import SaleEvent, Ticket
from app.databasemodels.pharmacy_workforce import Employee, SalaryExpense
from app.databasemodels.pharmacy_finance import Entry
from app.models.pharmacy_sales import Basket, Payment
from app.services import pharmacy_sales as sales
from app.services.pharmacy import branch, find, require, today
from app.services.pharmacy_workforce import INDIA
from app.services.store_orders_service import _money

DEFAULTS = {"SHOP RENT","ELECTRICITY","WATER","INTERNET","TRANSPORTATION","DELIVERY",
            "MAINTENANCE","PACKAGING","MARKETING","MISCELLANEOUS"}


def local_day(stamp):
    return stamp.astimezone(INDIA).date() if stamp.tzinfo else stamp.date()


def post(db, sid, uid, kind, reference, details, day=None):
    row = Entry(store_id=sid, created_by=uid, kind=kind, reference=kind+"/"+str(reference),
                details=details, day=day or today())
    db.add(row)
    db.flush()
    return row


def entries(db, sid, kind):
    return db.scalars(branch(Entry,sid).where(Entry.kind==kind).order_by(Entry.id)).all()


def categories(db,sid):
    return DEFAULTS | {e.details["name"] for e in entries(db,sid,"CATEGORY")}


def category(db,sid,uid,form):
    require(form.name not in categories(db,sid) and "SALAR" not in form.name and "PAYROLL" not in form.name,
            "Choose a new category. Salaries post automatically from payroll.")
    post(db,sid,uid,"CATEGORY",form.name,form.model_dump())


def receipt_bytes(data):
    try:
        raw = base64.b64decode(data,validate=True)
    except ValueError:
        raise HTTPException(422,"Invalid receipt.")
    require(len(raw)<=2097152 and (raw.startswith(b"\xff\xd8\xff") and raw.endswith(b"\xff\xd9")
            or raw.startswith(b"\x89PNG\r\n\x1a\n") and raw.endswith(b"IEND\xaeB\x60\x82")),
            "Choose a JPEG or PNG up to 2 MB.")
    return raw


def expense(db,sid,uid,form):
    require(form.category in categories(db,sid) and form.amount>0,"Check category and amount.")
    require(2000<=form.day.year<=2096,"Check expense date.")
    if form.receipt:
        receipt_bytes(form.receipt)
    for offset in range(form.months):
        year, month = divmod(form.day.month-1+offset,12)
        year += form.day.year
        month += 1
        day = date(year,month,min(form.day.day,calendar.monthrange(year,month)[1]))
        data = form.model_dump(mode="json",exclude={"day","receipt"})
        data["attached"] = bool(form.receipt and offset==0)
        item = post(db,sid,uid,"EXPENSE",form.reference+"/"+day.strftime("%Y-%m"),data,day)
        if data["attached"]:
            post(db,sid,uid,"RECEIPT",item.id,{"image":form.receipt})


def decide(db,sid,uid,form,key):
    row = find(db,Entry,sid,key)
    require(row.kind=="EXPENSE" and (row.day<=today() or form.decision=="REJECTED"),
            "Only incurred expenses can be approved.")
    post(db,sid,uid,"DECISION",key,dict(expense=key,status=form.decision))


def account(db,sid,uid,form):
    if form.representative:
        emp = find(db,Employee,sid,form.representative)
        require(not emp.ended and emp.joined<=today(),"Select an active representative.")
    for key,price in form.prices.items():
        med = find(db,Medicine,sid,key)
        require(0<price<=Decimal(sales.catalog_item(db,sid,med,False)["price"]),
                "Contract prices must be positive and within the catalog price.")
    post(db,sid,uid,"ACCOUNT",form.licence,form.model_dump(mode="json"))


def trade_rows(db,sid):
    return db.execute(select(Entry,Ticket).join(Ticket,Ticket.store_id==Entry.store_id)
        .where(Entry.store_id==sid,Entry.kind=="TRADE",
               Ticket.id==Entry.details["ticket"].as_integer())).all()


def trade(db,store,user,form):
    sid,uid = store.store_id,user.userid
    record = find(db,Entry,sid,form.account)
    require(record.kind=="ACCOUNT","Select a trade customer.")
    a = record.details
    require(bool(form.ticket)!=bool(form.lines),"Use one held order or enter bulk lines.")
    key = form.ticket
    if not key:
        ref = str(form.request_key)
        require(not db.scalar(branch(Ticket,sid).where(Ticket.request_key==ref)),"Order already submitted.")
        key = sales.submit(db,store,user,Basket(request_key=form.request_key,channel="POS",
            name=a["name"],mobile=a["mobile"],lines=form.lines),None,None)["id"]
    ticket = find(db,Ticket,sid,key)
    require(ticket.channel=="POS" and ticket.mobile==a["mobile"] and ticket.name==a["name"],
            "Hold the POS order with the trade customer's exact name and mobile.")
    prices = a["prices"]
    subtotal = Decimal(0)
    for line in ticket.lines:
        price = Decimal(prices.get(str(line["medicine_id"]),line["price"]))
        require(0<price<=Decimal(line["price"]),"Contract exceeds current price.")
        subtotal += price*line["units"]
    discount = _money(subtotal*Decimal(a["discount"])/100)
    require(discount<subtotal,"Check discounted total.")
    if form.method=="CREDIT":
        require(form.due and form.due>=today(),"Select a valid due date.")
        outstanding = sum(Decimal(t.invoice["total"]) for e,t in trade_rows(db,sid)
                          if e.details["account"]==record.id and t.status=="CREDIT")
        require(outstanding+subtotal-discount<=Decimal(a["limit"]),"Account credit limit exceeded.")
    invoice = sales.settle(db,store,user,key,Payment(method=form.method,discount=discount),prices)
    post(db,sid,uid,"TRADE",key,dict(account=record.id,ticket=key,
        due=form.due.isoformat() if form.method=="CREDIT" else None))
    return invoice


def supplier_ledger(db,sid):
    suppliers = {s.id:dict(id=s.id,name=s.name,balance=Decimal(0),items=[])
                 for s in db.scalars(branch(Supplier,sid))}
    def add(key,day,kind,reference,amount):
        account = suppliers[key]
        account["balance"] += amount
        account["items"].append(dict(day=day,kind=kind,reference=reference,amount=amount))
    for m,b,p in db.execute(select(Movement,Batch,Purchase).join_from(Movement,Batch).join_from(Batch,Purchase)
            .where(Movement.store_id==sid,Batch.store_id==sid,Purchase.store_id==sid,
                   (Movement.delta>0)|(Movement.action=="RETURN"))):
        add(p.supplier_id,local_day(m.created_at),m.action,b.invoice,m.delta*b.unit_cost)
    for e in entries(db,sid,"PAYMENT"):
        a = e.details
        add(a["supplier"],e.day,a["method"],a["reference"],-Decimal(a["amount"]))
    for row in suppliers.values():
        row["items"].sort(key=lambda x:x["day"])
    return suppliers


def payment(db,sid,uid,form):
    supplier = find(db,Supplier,sid,form.supplier)
    require(0<form.amount<=supplier_ledger(db,sid)[supplier.id]["balance"],"Check supplier balance.")
    post(db,sid,uid,"PAYMENT",form.reference,form.model_dump(mode="json"))


def report(db,sid,month):
    previous = (month-timedelta(days=1)).replace(day=1)
    totals = {d:dict(month=d,sales=Decimal(0),refunds=Decimal(0),tax=Decimal(0),stock_cost=Decimal(0),
                     damages=Decimal(0),expenses=Decimal(0),payroll=Decimal(0)) for d in (month,previous)}
    decisions = {e.details["expense"]:e.details["status"] for e in entries(db,sid,"DECISION")}
    expenses = []
    for e in entries(db,sid,"EXPENSE"):
        period = e.day.replace(day=1)
        status = decisions.get(e.id,"PENDING")
        if period in totals and status=="APPROVED":
            totals[period]["expenses"] += Decimal(e.details["amount"])
        if period==month:
            expenses.append(dict(id=e.id,day=e.day,status=status,**e.details))
    for row in db.scalars(branch(SalaryExpense,sid).where(SalaryExpense.period.in_(totals.keys()))):
        totals[row.period]["payroll"] += row.amount
    for event,t in db.execute(select(SaleEvent,Ticket).join_from(SaleEvent,Ticket)
            .where(SaleEvent.store_id==sid,Ticket.store_id==sid,SaleEvent.action.in_(["SALE","REFUND"]))):
        period = local_day(event.created_at).replace(day=1)
        if period in totals:
            refund = event.action=="REFUND"
            totals[period]["refunds" if refund else "sales"] += abs(event.amount)
            totals[period]["tax"] += Decimal(t.invoice["tax"])*(-1 if refund else 1)
    for m,b in db.execute(select(Movement,Batch).join_from(Movement,Batch)
            .where(Movement.store_id==sid,Batch.store_id==sid,Movement.action.in_(["DISPENSE","DAMAGE"]))):
        period = local_day(m.created_at).replace(day=1)
        if period in totals:
            totals[period]["stock_cost" if m.action=="DISPENSE" else "damages"] -= m.delta*b.unit_cost
    for r in totals.values():
        r["profit"] = r["sales"]-sum(r[k] for k in ("refunds","tax","stock_cost","damages","expenses","payroll"))
    return list(totals.values()),expenses


def snapshot(db,sid,month,owner):
    totals,expenses = report(db,sid,month)
    accounts = {e.id:dict(id=e.id,**e.details,outstanding=Decimal(0),orders=[]) for e in entries(db,sid,"ACCOUNT")}
    for e,t in trade_rows(db,sid):
        account = accounts[e.details["account"]]
        account["orders"].append(dict(ticket=t.id,status=t.status,due=e.details["due"],invoice=t.invoice))
        if t.status=="CREDIT":
            account["outstanding"] += Decimal(t.invoice["total"])
    medicines = []
    if owner:
        for med in db.scalars(branch(Medicine,sid)):
            try:
                line = sales.catalog_item(db,sid,med,False)
            except HTTPException:
                continue
            medicines.append(dict(id=med.id,name=line["name"],price=line["price"],rx=med.prescription))
    return dict(owner=owner,totals=totals,expenses=expenses,categories=sorted(categories(db,sid)),
                accounts=list(accounts.values()),suppliers=list(supplier_ledger(db,sid).values()),
                medicines=medicines,representatives=[dict(id=e.id,name=e.name) for e in db.scalars(
                    branch(Employee,sid).where(Employee.joined<=today(),Employee.ended.is_(None)))],
                held=[dict(id=t.id,name=t.name,lines=[dict(name=l["name"],units=l["units"]) for l in t.lines])
                      for t in db.scalars(branch(Ticket,sid).where(Ticket.channel=="POS",
                          Ticket.status.in_(["READY","APPROVED"])))] if owner else [])
