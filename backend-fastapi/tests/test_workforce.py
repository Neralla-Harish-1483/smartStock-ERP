import unittest
from datetime import date
from fastapi import HTTPException
from tests import test_pharmacy
from app.routes import pharmacy_workforce as api
from app.services.workforce_access import RIGHTS
from app.databasemodels.pharmacy_workforce import Employee, SalaryExpense, Payslip
from app.services.pharmacy_workforce import snapshot


class WorkforceTests(unittest.TestCase):
    def setUp(self):
        fixture = test_pharmacy.PharmacyTests()
        self.addCleanup(fixture.doCleanups)
        fixture.setUp()
        self.db, self.store = fixture.db, fixture.store
        self.ctx = (self.db, self.store.store_id, 7, RIGHTS | {"manage"}, None)
        self.period = date(2025, 1, 1)
        self.staff = api.StaffForm(name="Staff", phone="1234567890", department="Sales",
                                   role="Cashier", joined=self.period, pay_type="MONTHLY",
                                   rate=31000, allowance=3100, overtime_rate=60)
        api.add_employee(self.staff, self.ctx)
        api.create_shift(api.ShiftForm(name="Night", start="22:00", end="06:00", break_minutes=30), self.ctx)
        self.day = api.Attendance(employee_id=1, shift_id=1, day=self.period, status="PRESENT",
                                 clock_in="22:00", clock_out="07:00")
        self.pay = api.PayForm(employee_id=1, period=self.period, incentive=100,
                               statutory=20, statutory_note="Test", deduction=10, deduction_note="Test")

    def test_monthly(self):
        api.attendance(self.day, self.ctx)
        api.advance(api.SalaryAdvance(employee_id=1, period=self.period, amount=500, reference="A"), self.ctx)
        api.prepare(self.pay, self.ctx)
        api.attendance(api.Attendance(employee_id=1, shift_id=1, day="2025-01-02", status="ABSENT"), self.ctx)
        with self.assertRaises(HTTPException):
            api.approve(1, self.ctx)
        api.prepare(self.pay, self.ctx)
        api.approve(1, self.ctx)
        with self.assertRaises(HTTPException):
            api.approve(1, self.ctx)
        with self.assertRaises(HTTPException):
            api.attendance(self.day, self.ctx)
        payment = api.PaymentForm(reference="R")
        api.pay(1, payment, self.ctx)
        with self.assertRaises(HTTPException):
            api.pay(1, payment, self.ctx)
        self.assertEqual(self.db.query(SalaryExpense).one().amount, 33160)
        data = snapshot(*self.ctx, self.period)
        self.assertEqual(data["slips"][0].net, 32630)
        self.assertEqual(data["performance"][0]["worked"], 510)
        self.assertEqual(data["performance"][0]["overtime"], 60)

    def test_daily(self):
        api.edit_employee(1, self.staff.model_copy(update={"pay_type":"DAILY"}), self.ctx)
        api.request_leave(api.RequestLeave(employee_id=1, start=self.period, end=self.period,
                                           paid=True, reason="Test"), self.ctx)
        with self.assertRaises(HTTPException):
            api.prepare(self.pay, self.ctx)
        api.decide_leave(1, api.Decision(decision="APPROVED"), self.ctx)
        with self.assertRaises(HTTPException):
            api.attendance(self.day, self.ctx)
        api.prepare(self.pay, self.ctx)
        self.assertEqual(self.db.query(Payslip).one().gross, 31200)

    def test_isolation(self):
        api.add_employee(self.staff, self.ctx)
        emp = self.db.get(Employee, 1)
        emp.user_id = 9
        self.db.commit()
        api.prepare(self.pay, self.ctx)
        limited = (self.db, self.store.store_id, 9, set(), emp)
        data = snapshot(*limited, self.period)
        self.assertEqual(len(data["employees"]), 1)
        self.assertNotIn("rate", data["employees"][0])
        self.assertFalse(data["slips"])
        with self.assertRaises(HTTPException):
            api.prepare(self.pay, limited)
        with self.assertRaises(HTTPException):
            api.approve(1, (self.db, self.store.store_id, 9, RIGHTS, emp))
        with self.assertRaises(HTTPException):
            api.attendance(self.day, (self.db, 999, 7, RIGHTS, None))
