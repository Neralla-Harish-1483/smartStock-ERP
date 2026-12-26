import calendar
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy import select, func
from fastapi import HTTPException
from app.db_models import TUsers
from app.databasemodels.pharmacy_workforce import (
    Employee, Workday, Shift, Leave, Advance, Payslip, SalaryExpense, StaffEvent,
)
from app.databasemodels.pharmacy_sales import SaleEvent, Reviewer, Counter
from app.services.pharmacy import branch, find, require, today
from app.services.store_orders_service import _money
from app.services.workforce_access import ROLES, RIGHTS, permitted, platform_user

INDIA = timezone(timedelta(hours=5, minutes=30))


def month_end(period):
    require(period.day == 1 and 2000 <= period.year <= 2100, "Select a payroll month.")
    return period.replace(day=calendar.monthrange(period.year, period.month)[1])


def dates(start, end):
    require(0 <= (end - start).days < 366, "Choose a valid date range up to one year.")
    return [start + timedelta(days=i) for i in range((end-start).days+1)]


def minutes(start, end):
    return ((end.hour-start.hour)*60 + end.minute-start.minute) % 1440


def audit(db, sid, uid, action, record, employee=None):
    db.add(StaffEvent(store_id=sid, created_by=uid, employee_id=employee,
                      action=action, record=str(record)))


def employment_window(emp, start, end):
    require(start >= emp.joined and (not emp.ended or end <= emp.ended),
            "Dates must fall within employment.")


def unlocked(db, sid, eid, start, end):
    locked = db.scalar(branch(Payslip, sid).where(
        Payslip.employee_id == eid, Payslip.period.between(start.replace(day=1), end.replace(day=1)),
        Payslip.status.in_(["APPROVED", "PAID"])))
    require(not locked, "Approved payroll locks this period.")


def save_employee(db, sid, uid, rights, form, key=None):
    permitted(rights, "manage")
    require(form.role in ROLES, "Unknown role.")
    grants = sorted(set(form.permissions if form.permissions is not None else ROLES[form.role]))
    require(set(grants) <= RIGHTS, "Unknown permission.")
    require(form.rate > 0, "Basic rate must be positive.")
    target = None
    if form.username:
        target = db.scalar(select(TUsers).where(func.lower(TUsers.username) == form.username.lower(),
            TUsers.isactive.is_(True), TUsers.status.is_(True), TUsers.is_deleted.is_(False)))
        require(target and not platform_user(target) and target.userid != uid,
                "Use an active staff login, or leave the login blank for a record without access.")
    if key:
        emp = find(db, Employee, sid, key)
        require(not emp.user_id or (target and target.userid == emp.user_id),
                "An employee's linked account cannot be replaced.")
        require(emp.joined == form.joined, "The joining date is fixed after onboarding.")
        if emp.user_id and "review" in emp.permissions and "review" not in grants:
            invalidate_reviewer(db, sid, emp.user_id)
        if emp.user_id and "sales" in emp.permissions and "sales" not in grants:
            check_register(db, sid, emp.user_id)
    else:
        emp = Employee(store_id=sid, created_by=uid)
        db.add(emp)
    for field, value in form.model_dump(exclude={"permissions", "username"}).items():
        setattr(emp, field, value)
    emp.user_id = target.userid if target else None
    emp.permissions = grants
    db.flush()
    audit(db, sid, uid, "EMPLOYEE_UPDATED" if key else "EMPLOYEE_ADDED",
          emp.code + " / " + emp.role + " / " + ",".join(grants), emp.id)
    return {"employee_code": emp.code}


def check_register(db, sid, user_id):
    require(not db.scalar(branch(Counter, sid).where(Counter.created_by == user_id, Counter.closed_at.is_(None))),
            "Close this employee's counter first.")


def invalidate_reviewer(db, sid, user_id):
    grant = db.scalar(branch(Reviewer, sid).where(Reviewer.user_id == user_id))
    if grant:
        grant.active = False


def employment(db, sid, uid, rights, form, key):
    permitted(rights, "manage")
    emp = find(db, Employee, sid, key)
    if form.active:
        require(emp.ended, "Employee is already active.")
        unlocked(db, sid, key, emp.ended, today())
        emp.ended = None
    else:
        end = form.last_day
        require(not emp.ended and end and emp.joined <= end <= today(), "Check the last working day.")
        require(not db.scalar(branch(Payslip, sid).where(Payslip.employee_id == key,
                Payslip.period >= end.replace(day=1), Payslip.status != "DRAFT")),
                "The last month already has approved payroll.")
        require(not db.scalar(branch(Workday, sid).where(Workday.employee_id == key,
                Workday.day > end, Workday.status.in_(["PRESENT","ABSENT"]))),
                "Recorded attendance exists after this date.")
        require(not db.scalar(branch(Leave, sid).where(Leave.employee_id == key, Leave.end > end,
                Leave.status != "REJECTED")), "Leave extends beyond the last working day.")
        if emp.user_id:
            check_register(db,sid,emp.user_id)
            invalidate_reviewer(db,sid,emp.user_id)
        emp.ended = end
    audit(db,sid,uid,"REACTIVATED" if form.active else "DEACTIVATED",emp.ended or today(),key)


def shift(db, sid, uid, rights, form):
    permitted(rights,"schedule")
    require(minutes(form.start,form.end) > form.break_minutes, "The break must fit within the shift.")
    db.add(Shift(store_id=sid, created_by=uid, **form.model_dump()))
    audit(db,sid,uid,"SHIFT_CREATED",form.name)


def attendance(db, sid, uid, rights, form):
    permitted(rights,"schedule")
    emp = find(db, Employee, sid, form.employee_id)
    end = form.through or form.day
    days = dates(form.day,end)
    require(len(days) <= 31, "Schedule up to 31 days at a time.")
    employment_window(emp,form.day,end)
    unlocked(db,sid,emp.id,form.day,end)
    require(not db.scalar(branch(Leave,sid).where(Leave.employee_id==emp.id,
            Leave.status=="APPROVED",Leave.start<=end,Leave.end>=form.day)),
            "An approved leave overlaps these dates.")
    duty = find(db,Shift,sid,form.shift_id) if form.shift_id else None
    require(duty or form.status=="OFF", "Select a shift.")
    worked = overtime = 0
    if form.status in ("ABSENT","PRESENT"):
        require(end == form.day and end <= today(), "Record attendance one day at a time through today.")
    if form.status=="PRESENT":
        require(form.clock_in and form.clock_out,"Enter both clock times.")
        worked = minutes(form.clock_in,form.clock_out)-duty.break_minutes
        require(worked>0,"Invalid working hours.")
        overtime = max(0, worked - (minutes(duty.start,duty.end)-duty.break_minutes))
    existing = {w.day:w for w in db.scalars(branch(Workday,sid).where(
        Workday.employee_id==emp.id,Workday.day.between(form.day,end)))}
    for day in days:
        item = existing.get(day)
        if item:
            require(len(days)==1 or item.status=="SCHEDULED",
                    "Bulk scheduling cannot overwrite recorded attendance or a day off.")
        else:
            item = Workday(store_id=sid,created_by=uid,employee_id=emp.id,day=day)
            db.add(item)
        item.shift_id = duty.id if duty and form.status!="OFF" else None
        item.status = form.status
        item.clock_in = form.clock_in if worked else None
        item.clock_out = form.clock_out if worked else None
        item.worked, item.overtime = worked, overtime
    audit(db,sid,uid,"ATTENDANCE",f"{form.day} to {end} / {form.status} / {worked} min / OT {overtime}",emp.id)


def leave(db,sid,uid,rights,form):
    emp = find(db,Employee,sid,form.employee_id)
    if emp.user_id != uid:
        permitted(rights,"leave")
    dates(form.start,form.end)
    employment_window(emp,form.start,form.end)
    unlocked(db,sid,emp.id,form.start,form.end)
    require(not db.scalar(branch(Leave,sid).where(Leave.employee_id==emp.id,Leave.status!="REJECTED",
            Leave.start<=form.end,Leave.end>=form.start)), "Overlapping leave request.")
    db.add(Leave(store_id=sid,created_by=uid,status="PENDING",**form.model_dump()))
    audit(db,sid,uid,"LEAVE_REQUESTED",f"{form.start} to {form.end}",emp.id)


def decide(db,sid,uid,rights,form,key):
    permitted(rights,"leave")
    item = find(db,Leave,sid,key)
    emp = find(db,Employee,sid,item.employee_id)
    require(emp.user_id != uid, "You cannot decide your own leave.")
    require(item.status=="PENDING","Leave has already been decided.")
    if form.decision=="APPROVED":
        unlocked(db,sid,emp.id,item.start,item.end)
        require(not db.scalar(branch(Workday,sid).where(Workday.employee_id==emp.id,
                Workday.day.between(item.start,item.end), Workday.status.in_(["PRESENT","ABSENT","OFF"]))),
                "Leave overlaps recorded attendance or a day off.")
    item.status, item.decided_by = form.decision, uid
    audit(db,sid,uid,"LEAVE_"+item.status,key,emp.id)


def advance(db,sid,uid,rights,form):
    permitted(rights,"prepare")
    emp = find(db,Employee,sid,form.employee_id)
    end = month_end(form.period)
    require(form.amount>0 and emp.joined<=end and (not emp.ended or emp.ended>=form.period),
            "Check amount and employment month.")
    unlocked(db,sid,emp.id,form.period,end)
    db.add(Advance(store_id=sid,created_by=uid,**form.model_dump()))
    audit(db,sid,uid,"ADVANCE_RECORDED",form.reference,emp.id)


def calculate(db,sid,emp,period,inputs):
    end = month_end(period)
    start, last = max(emp.joined, period), min(end, emp.ended or end)
    require(start<=last, "No employment in the selected month.")
    attendance_rows = db.scalars(branch(Workday,sid).where(
        Workday.employee_id==emp.id, Workday.day.between(start,last))).all()
    paid, unpaid = set(), set()
    for item in db.scalars(branch(Leave,sid).where(Leave.employee_id==emp.id,
                Leave.start<=last,Leave.end>=start, Leave.status!="REJECTED")):
        require(item.status=="APPROVED","Resolve pending leave before preparing payroll.")
        (paid if item.paid else unpaid).update(dates(max(item.start,start),min(item.end,last)))
    present = absent = ot = 0
    for row in attendance_rows:
        require(row.status!="SCHEDULED" or row.day in paid|unpaid,
                "Mark all scheduled days before preparing payroll.")
        present += int(row.status=="PRESENT")
        absent += int(row.status=="ABSENT")
        ot += row.overtime
    days = (last-start).days+1
    payable = days-absent-len(unpaid) if emp.pay_type=="MONTHLY" else present+len(paid)
    base = _money(emp.rate * payable / (end.day if emp.pay_type=="MONTHLY" else 1))
    allowance = _money(emp.allowance * payable / end.day)
    overtime = _money(emp.overtime_rate * ot / 60)
    advances = db.scalar(select(func.sum(Advance.amount)).where(
        Advance.store_id==sid,Advance.employee_id==emp.id,Advance.period==period)) or Decimal(0)
    gross = base+allowance+overtime+Decimal(inputs["incentive"])
    net = gross-advances-Decimal(inputs["statutory"])-Decimal(inputs["deduction"])
    require(0 <= net <= gross < 10**10,"Deductions exceed earnings or the amount is out of range.")
    return dict(name=emp.name,code=emp.code,department=emp.department,role=emp.role,
                pay_type=emp.pay_type,rate=str(emp.rate),present=present,absent=absent,paid_leave=len(paid),
                unpaid_leave=len(unpaid),payable_days=payable,employed_days=days,basic=str(base),
                allowance=str(allowance),overtime_minutes=ot,overtime=str(overtime),advances=str(advances),
                inputs=inputs),gross,net


def prepare(db,sid,uid,rights,form):
    permitted(rights,"prepare")
    require(not form.statutory or form.statutory_note,"Describe the statutory deductions.")
    require(not form.deduction or form.deduction_note,"Describe other deductions.")
    emp = find(db,Employee,sid,form.employee_id)
    require(form.period<=today(),"Cannot prepare payroll for a future month.")
    slip = db.scalar(branch(Payslip,sid).where(Payslip.employee_id==emp.id,Payslip.period==form.period))
    if not slip:
        slip = Payslip(store_id=sid,employee_id=emp.id,period=form.period,status="DRAFT")
    require(slip.status=="DRAFT","Approved payroll cannot be changed.")
    inputs = form.model_dump(mode="json",exclude={"period","employee_id"})
    slip.breakdown, slip.gross, slip.net = calculate(db,sid,emp,form.period,inputs)
    slip.created_by=uid
    db.add(slip)
    audit(db,sid,uid,"PAYROLL_DRAFT",form.period,emp.id)


def approve(db,sid,uid,rights,form,key):
    permitted(rights,"approve")
    slip = find(db,Payslip,sid,key)
    emp = find(db,Employee,sid,slip.employee_id)
    require(emp.user_id != uid,"You cannot approve your own pay.")
    require(slip.status=="DRAFT","Only drafts can be approved.")
    latest = calculate(db,sid,emp,slip.period,slip.breakdown["inputs"])
    require(latest==(slip.breakdown,slip.gross,slip.net),"Payroll inputs changed. Prepare a fresh draft.")
    slip.status, slip.approved_by, slip.approved_at = "APPROVED",uid,datetime.now(timezone.utc)
    db.add(SalaryExpense(store_id=sid,created_by=uid,payslip_id=key,period=slip.period,amount=slip.gross))
    audit(db,sid,uid,"PAYROLL_APPROVED",key,emp.id)


def pay(db,sid,uid,rights,form,key):
    permitted(rights,"pay")
    slip = find(db,Payslip,sid,key)
    require(slip.status=="APPROVED","Only approved pay can be recorded.")
    require(find(db,Employee,sid,slip.employee_id).user_id!=uid,"You cannot mark yourself paid.")
    slip.status,slip.paid_by,slip.paid_at = "PAID",uid,datetime.now(timezone.utc)
    slip.payment_reference = form.reference
    audit(db,sid,uid,"SALARY_PAID",form.reference,slip.employee_id)


def snapshot(db,sid,uid,rights,own,period):
    end = month_end(period)
    self_id = own.id if own else None
    finance = bool(rights & {"prepare","approve","pay"})
    team = bool(rights & {"schedule","leave","manage"})
    employees = []
    query = branch(Employee,sid).order_by(Employee.name)
    if not team and not finance:
        query = query.where(Employee.id==self_id)
    for emp in db.scalars(query):
        record = dict(id=emp.id,code=emp.code,name=emp.name,role=emp.role,department=emp.department,
                      joined=emp.joined,ended=emp.ended)
        if "manage" in rights:
            login = db.get(TUsers,emp.user_id) if emp.user_id else None
            record.update(username=login.username if login else "",permissions=emp.permissions,
                          email=emp.email,phone=emp.phone)
        if finance or "manage" in rights:
            record.update(pay_type=emp.pay_type,rate=emp.rate,allowance=emp.allowance,overtime_rate=emp.overtime_rate)
        employees.append(record)
    shifts = db.scalars(branch(Shift,sid).order_by(Shift.name)).all()
    work = branch(Workday,sid).where(Workday.day.between(period,end)).order_by(Workday.day.desc())
    if not (team or finance):
        work = work.where(Workday.employee_id==self_id)
    days = db.scalars(work).all()
    leave_query = branch(Leave,sid).where(Leave.start<=end,Leave.end>=period)
    if "leave" not in rights:
        leave_query = leave_query.where(Leave.employee_id==self_id)
    leaves = db.scalars(leave_query.order_by(Leave.id.desc())).all()
    pay_query = branch(Payslip,sid).where(Payslip.period==period)
    adv_query = branch(Advance,sid).where(Advance.period==period)
    if not finance:
        pay_query = pay_query.where(Payslip.employee_id==self_id,Payslip.status!="DRAFT")
        adv_query = adv_query.where(Advance.employee_id==self_id)
    slips = db.scalars(pay_query.order_by(Payslip.id.desc())).all()
    advances = db.scalars(adv_query.order_by(Advance.id.desc())).all()
    expense = db.scalar(select(func.sum(SalaryExpense.amount)).where(
        SalaryExpense.store_id==sid,SalaryExpense.period==period)) if finance else None
    start_at = datetime.combine(period,datetime.min.time(),INDIA)
    end_at = datetime.combine(end+timedelta(days=1),datetime.min.time(),INDIA)
    events = []
    performance = []
    if team:
        events = db.scalars(branch(StaffEvent,sid).where(
            StaffEvent.created_at>=start_at,StaffEvent.created_at<end_at
        ).order_by(StaffEvent.id.desc()).limit(200)).all()
        sales = dict(db.execute(select(SaleEvent.created_by,func.count(SaleEvent.id)).where(
            SaleEvent.store_id==sid,SaleEvent.action=="SALE",SaleEvent.created_at>=start_at,
            SaleEvent.created_at<end_at).group_by(SaleEvent.created_by)).all())
        for emp in db.scalars(query):
            rows = [w for w in days if w.employee_id==emp.id]
            performance.append(dict(employee_id=emp.id,present=sum(w.status=="PRESENT" for w in rows),
                absent=sum(w.status=="ABSENT" for w in rows),worked=sum(w.worked for w in rows),
                overtime=sum(w.overtime for w in rows),bills=sales.get(emp.user_id,0)))
    return dict(permissions=sorted(rights),roles=ROLES if "manage" in rights else {},
                employee_id=self_id,employees=employees,shifts=shifts,days=days,leave=leaves,
                advances=advances,slips=slips,expense=expense or 0,performance=performance,events=events)
