import unittest
from datetime import date
from uuid import uuid4
from fastapi import HTTPException
from tests import test_pharmacy
from app.databasemodels.pharmacy import Medicine, Batch
from app.databasemodels.pharmacy_finance import Entry
from app.routes import pharmacy_finance as api
from app.services import pharmacy_sales as sales
from app.services.pharmacy import today
from app.models.pharmacy_sales import Register


class FinanceTests(unittest.TestCase):
    def setUp(self):
        fixture = test_pharmacy.PharmacyTests()
        self.addCleanup(fixture.doCleanups)
        fixture.setUp()
        self.f = fixture
        self.db = fixture.db
        Entry.__table__.create(self.db.get_bind())
        self.ctx = (*fixture.ctx,True)
        self.sid = fixture.store.store_id
        self.month = today().replace(day=1)

    def test_recurring(self):
        api.category(api.Category(name="Test"),self.ctx)
        form = api.Expense(category="Test",day=date(2024,1,31),months=2,amount=10,
                           method="CASH",reference="A",note="Test")
        api.expense(form,self.ctx)
        rows = api.ledger.entries(self.db,self.sid,"EXPENSE")
        self.assertEqual(rows[1].day,date(2024,2,29))
        key = rows[0].id
        approve = api.Decision(decision="APPROVED")
        with self.assertRaises(HTTPException):
            api.decide(key,approve,(*self.f.ctx,False))
        api.decide(key,approve,self.ctx)
        with self.assertRaises(HTTPException):
            api.decide(key,approve,self.ctx)
        totals,_ = api.ledger.report(self.db,self.sid,date(2024,2,1))
        self.assertEqual(totals[1]["profit"],-10)
        self.assertEqual(totals[0]["expenses"],0)
        self.assertFalse(api.ledger.entries(self.db,999,"EXPENSE"))

    def test_suppliers(self):
        self.f.receive("A",self.f.line())
        self.f.adjust("RETURN",quantity=2)
        api.payment(api.SupplierPayment(supplier=1,amount=5,reference="X",method="BANK"),self.ctx)
        self.assertEqual(api.ledger.supplier_ledger(self.db,self.sid)[1]["balance"],17.5)
        with self.assertRaises(HTTPException):
            api.payment(api.SupplierPayment(supplier=1,amount=18,reference="Y",method="BANK"),self.ctx)

    def test_bulk(self):
        self.f.receive("A",self.f.line())
        sales.register(*self.f.ctx,Register(action="OPEN",amount=0))
        self.db.commit()
        api.account(api.Account(name="Trade",licence="LIC",mobile="1234567890",address="Test",
                                limit=10,discount=10,prices={1:2}),self.ctx)
        def order():
            return api.trade(api.Trade(account=1,method="CREDIT",due=today(),request_key=uuid4(),
                                       lines=[dict(medicine_id=1,quantity=4)]),self.ctx)
        with self.assertRaises(HTTPException):
            order()
        self.db.get(Medicine,1).prescription = False
        self.db.commit()
        invoice = order()
        self.assertEqual(float(invoice["total"]),7.2)
        with self.assertRaises(HTTPException):
            order()
        self.assertEqual(self.db.get(Batch,1).quantity,16)
        report = api.ledger.snapshot(self.db,self.sid,self.month,True)
        self.assertEqual(float(report["accounts"][0]["outstanding"]),7.2)
        self.assertEqual(float(report["totals"][0]["profit"]),2.2)
