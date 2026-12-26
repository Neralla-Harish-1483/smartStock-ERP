from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Response, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.env import get_db
from app.routes.store_orders import get_authenticated_user
from app.models.pharmacy_workforce import (
    StaffForm, Employment, ShiftForm, Attendance, RequestLeave, Decision, PayForm,
    SalaryAdvance, PaymentForm,
)
from app.services import pharmacy_workforce as staff
from app.services.workforce_access import access
from app.services.pharmacy import lock_branch

router = APIRouter(prefix="/stores/{store_code}/pharmacy/workforce", tags=["Pharmacy workforce"])


def context(store_code: str, user=Depends(get_authenticated_user), db: Session=Depends(get_db)):
    store, employee, rights = access(db,store_code,user)
    return db,store.store_id,user.userid,rights,employee


def write(ctx, operation, form, *args):
    db,sid,uid,rights,_ = ctx
    try:
        lock_branch(db,sid)
        result = operation(db,sid,uid,rights,form,*args)
        db.commit()
        return result or {"saved":True}
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409,"Duplicate branch record, account or payment reference.") from exc
    except Exception:
        db.rollback()
        raise


@router.get("")
def records(response:Response, month:str=Query(pattern=r"^20[0-9]{2}-(0[1-9]|1[0-2])$"),ctx=Depends(context)):
    response.headers["Cache-Control"]="private, no-store"
    return staff.snapshot(*ctx,date.fromisoformat(month+"-01"))


@router.post("/employees")
def add_employee(form:StaffForm,ctx=Depends(context)):
    return write(ctx,staff.save_employee,form)


@router.post("/employees/{key}")
def edit_employee(key:int,form:StaffForm,ctx=Depends(context)):
    return write(ctx,staff.save_employee,form,key)


@router.post("/employees/{key}/status")
def change_employment(key:int,form:Employment,ctx=Depends(context)):
    return write(ctx,staff.employment,form,key)


@router.post("/shifts")
def create_shift(form:ShiftForm,ctx=Depends(context)):
    return write(ctx,staff.shift,form)


@router.post("/attendance")
def attendance(form:Attendance,ctx=Depends(context)):
    return write(ctx,staff.attendance,form)


@router.post("/leave")
def request_leave(form:RequestLeave,ctx=Depends(context)):
    return write(ctx,staff.leave,form)


@router.post("/leave/{key}")
def decide_leave(key:int,form:Decision,ctx=Depends(context)):
    return write(ctx,staff.decide,form,key)


@router.post("/advances")
def advance(form:SalaryAdvance,ctx=Depends(context)):
    return write(ctx,staff.advance,form)


@router.post("/payroll")
def prepare(form:PayForm,ctx=Depends(context)):
    return write(ctx,staff.prepare,form)


@router.post("/payroll/{key}/approve")
def approve(key:int,ctx=Depends(context)):
    return write(ctx,staff.approve,None,key)


@router.post("/payroll/{key}/pay")
def pay(key:int,form:PaymentForm,ctx=Depends(context)):
    return write(ctx,staff.pay,form,key)
