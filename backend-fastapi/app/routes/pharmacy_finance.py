from datetime import date
from fastapi import APIRouter, Depends, Query, Response, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.env import get_db
from app.routes.store_orders import get_authenticated_user
from app.services.workforce_access import access, permitted
from app.services.pharmacy import branch, lock_branch, require
from app.services import pharmacy_finance as ledger
from app.models.pharmacy_finance import Account, Trade, SupplierPayment, Expense, Decision, Category

router = APIRouter(prefix="/stores/{store_code}/pharmacy/finance",tags=["Pharmacy finance"])


def context(store_code: str,user=Depends(get_authenticated_user),db:Session=Depends(get_db)):
    store,_,rights = access(db,store_code,user)
    permitted(rights,"finance")
    return db,store,user,"manage" in rights


def write(ctx,operation,form,*args):
    db,store,user,owner = ctx
    try:
        lock_branch(db,store.store_id)
        if operation in (ledger.trade,ledger.account,ledger.decide):
            require(owner,"Owner approval required.")
        if operation==ledger.trade:
            result = operation(db,store,user,form)
        else:
            result = operation(db,store.store_id,user.userid,form,*args)
        db.commit()
        return result or {"saved":True}
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409,"Duplicate reference or decision.") from exc
    except Exception:
        db.rollback()
        raise


@router.get("")
def records(response:Response,month:str=Query(pattern=r"^20[0-9]{2}-(0[1-9]|1[0-2])$"),ctx=Depends(context)):
    db,store,_,owner = ctx
    response.headers["Cache-Control"]="private, no-store"
    return ledger.snapshot(db,store.store_id,date.fromisoformat(month+"-01"),owner)


@router.get("/receipt/{key}")
def receipt(key:int,ctx=Depends(context)):
    db,store,_,_ = ctx
    entry = db.scalar(branch(ledger.Entry,store.store_id).where(ledger.Entry.reference==f"RECEIPT/{key}"))
    if not entry:
        raise HTTPException(404,"Receipt unavailable.")
    raw = ledger.receipt_bytes(entry.details["image"])
    ext = "png" if raw.startswith(b"\x89PNG") else "jpg"
    return Response(raw,media_type="application/octet-stream",headers={
        "Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
        "Content-Disposition":f'attachment; filename="receipt-{key}.{ext}"'})


@router.post("/expenses/{key}")
def decide(key:int,form:Decision,ctx=Depends(context)):
    return write(ctx,ledger.decide,form,key)


@router.post("/categories")
def category(form:Category,ctx=Depends(context)):
    return write(ctx,ledger.category,form)


@router.post("/expenses")
def expense(form:Expense,ctx=Depends(context)):
    return write(ctx,ledger.expense,form)


@router.post("/accounts")
def account(form:Account,ctx=Depends(context)):
    return write(ctx,ledger.account,form)


@router.post("/trade")
def trade(form:Trade,ctx=Depends(context)):
    return write(ctx,ledger.trade,form)


@router.post("/payments")
def payment(form:SupplierPayment,ctx=Depends(context)):
    return write(ctx,ledger.payment,form)
