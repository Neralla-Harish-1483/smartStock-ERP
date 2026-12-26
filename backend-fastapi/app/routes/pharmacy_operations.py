from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
from math import ceil
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import Field
from sqlalchemy.orm import Session
from app.env import get_db
from app.routes.store_orders import get_authenticated_user
from app.databasemodels.pharmacy_sales import Ticket, SaleEvent
from app.databasemodels.pharmacy_workforce import Employee
from app.databasemodels.pharmacy_finance import Entry
from app.models.pharmacy import Form, Quantity
from app.services.pharmacy import branch, find, lock_branch, require, snapshot, today
from app.services.pharmacy_finance import local_day, post, trade_rows, report
from app.services.workforce_access import access, permitted

router = APIRouter(prefix="/stores/{store_code}/pharmacy/operations",tags=["Pharmacy operations"])


def context(store_code:str,user=Depends(get_authenticated_user),db:Session=Depends(get_db)):
    store,employee,rights = access(db,store_code,user)
    return db,store.store_id,user.userid,rights,employee


@router.get("/insights")
def insights(response:Response,month:str=Query(pattern=r"^20[0-9]{2}-(0[1-9]|1[0-2])$"),ctx=Depends(context)):
    db,sid,_,rights,_ = ctx
    permitted(rights,"insights")
    response.headers["Cache-Control"]="private, no-store"
    period = date.fromisoformat(month+"-01")
    day = today()
    start = day-timedelta(days=28)
    sales = defaultdict(Decimal)
    demand = defaultdict(int)
    events = db.execute(branch(SaleEvent,sid).add_columns(Ticket).join(Ticket,Ticket.id==SaleEvent.ticket_id)
        .where(Ticket.store_id==sid,SaleEvent.action.in_(["SALE","REFUND"]),
               SaleEvent.created_at>=min(start,period)-timedelta(days=1)))
    for event,ticket in events:
        when = local_day(event.created_at)
        if when.replace(day=1)==period:
            sales[when.isoformat()] += event.amount
        if start<=when<day and event.action=="SALE" and ticket.status!="REFUNDED":
            for line in ticket.lines:
                demand[line["medicine_id"]] += line["units"]
    stock = snapshot(db,sid)
    risk = defaultdict(int)
    by_med = {m["id"]:m for m in stock["medicines"]}
    lots = []
    for b in stock["batches"]:
        med = by_med.get(b["medicine_id"])
        if not med or not b["quantity"] or b["days_left"]>med["alert_days"]:
            continue
        if b["eligible"]:
            risk[med["id"]] += b["quantity"]
        lots.append(dict(name=med["product_name"],number=b["number"],quantity=b["quantity"],
                         expires=b["expires"],days=b["days_left"],state=b["state"]))
    rows = []
    for key,m in by_med.items():
        forecast = ceil(demand[key]/2)
        target = max(forecast,m["minimum_stock"],m["reorder_level"] or 0)
        rows.append(dict(name=m["product_name"],strength=m["strength"],sold=demand[key],
                         available=m["available"],forecast=forecast,expiring=risk[key],
                         shortage=max(0,target-m["available"])))
    rows.sort(key=lambda r:(-r["shortage"],-r["sold"],r["name"]))
    due = []
    if "finance" in rights:
        for e,t in trade_rows(db,sid):
            if t.status=="CREDIT" and date.fromisoformat(e.details["due"])<=day+timedelta(days=7):
                due.append(dict(name=t.name,due=e.details["due"],number=t.invoice["number"],amount=t.invoice["total"]))
    return dict(days=dict(sorted(sales.items())),stock=rows,lots=lots,due=due,
                totals=report(db,sid,period)[0] if "finance" in rights else None)


class Dispatch(Form):
    action:Literal["ASSIGNED","IN_TRANSIT","DELIVERED","FAILED"]
    driver:Quantity|None=None
    carrier:str=Field(default="",max_length=80)
    tracking:str=Field(default="",max_length=100)
    note:str=Field(default="",max_length=160)


def active(emp):
    return emp and not emp.ended and emp.joined<=today() and emp.user_id and "deliver" in emp.permissions


def latest(db,sid):
    events = db.scalars(branch(Entry,sid).where(Entry.kind=="DELIVERY").order_by(Entry.id))
    return {e.details["ticket"]:e for e in events}


@router.get("/deliveries")
def deliveries(response:Response,ctx=Depends(context)):
    db,sid,_,rights,employee = ctx
    manager = "dispatch" in rights
    if not manager:
        permitted(rights,"deliver")
    response.headers["Cache-Control"]="private, no-store"
    drivers = [dict(id=e.id,name=e.name) for e in db.scalars(branch(Employee,sid)) if active(e)] if manager else []
    records = latest(db,sid)
    rows = []
    for t in db.scalars(branch(Ticket,sid).where(Ticket.channel=="DELIVERY",
            Ticket.status=="COMPLETED").order_by(Ticket.id.desc())):
        event = records.get(t.id)
        info = event.details if event else dict(action="READY")
        if not manager and (not employee or info.get("driver")!=employee.id or info["action"] in ("DELIVERED","FAILED")):
            continue
        rows.append(dict(id=t.id,name=t.name,address=t.address,mobile=t.mobile,
                         updated=event.created_at if event else None,**info))
    return dict(manager=manager,drivers=drivers,rows=rows)


@router.post("/deliveries/{key}")
def dispatch(key:int,form:Dispatch,ctx=Depends(context)):
    db,sid,uid,rights,employee = ctx
    try:
        lock_branch(db,sid)
        t = find(db,Ticket,sid,key)
        require(t.channel=="DELIVERY" and t.status=="COMPLETED","Select a paid home delivery.")
        event = latest(db,sid).get(key)
        prev = event.details if event else dict(action="READY")
        if form.action=="ASSIGNED":
            permitted(rights,"dispatch")
            require(prev["action"] in ("READY","FAILED","ASSIGNED"),"Delivery is already underway.")
            require(bool(form.driver)!=bool(form.carrier),"Choose a driver or external carrier.")
            if form.driver:
                require(active(find(db,Employee,sid,form.driver)),"Choose an active driver.")
            else:
                require(form.tracking,"Enter the carrier reference.")
            info = form.model_dump()
        else:
            if "dispatch" not in rights:
                permitted(rights,"deliver")
                if not employee or prev.get("driver")!=employee.id:
                    raise HTTPException(403,"This delivery is not assigned to you.")
            require((prev["action"]=="ASSIGNED" and form.action in ("IN_TRANSIT","FAILED")) or
                    (prev["action"]=="IN_TRANSIT" and form.action in ("DELIVERED","FAILED")),
                    "Refresh and check delivery status.")
            require(form.action!="FAILED" or form.note,"Enter the failed delivery reason.")
            info = dict(prev,action=form.action,note=form.note)
        post(db,sid,uid,"DELIVERY",f"{key}/{event.id if event else 0}",dict(info,ticket=key))
        db.commit()
        return {"saved":True}
    except Exception:
        db.rollback()
        raise
