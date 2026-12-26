import unittest
from datetime import timedelta
from uuid import uuid4
from fastapi import HTTPException, Response
from tests import test_pharmacy
from app.routes import pharmacy_operations as api
from app.databasemodels.pharmacy import Medicine
from app.databasemodels.pharmacy_finance import Entry
from app.databasemodels.pharmacy_sales import Ticket, SaleEvent
from app.routes.pharmacy_workforce import add_employee, StaffForm
from app.services.workforce_access import RIGHTS
from app.services import pharmacy_sales as sales
from app.models.pharmacy_sales import Register, Basket, Payment


class OperationsTests(unittest.TestCase):
    def setUp(self):
        fixture = test_pharmacy.PharmacyTests()
        self.addCleanup(fixture.doCleanups)
        fixture.setUp()
        self.f = fixture
        self.db = fixture.db
        Entry.__table__.create(self.db.get_bind())
        self.ctx = (self.db,fixture.store.store_id,7,RIGHTS|{"manage"},None)
        self.month = api.today().strftime("%Y-%m")

    def test_delivery(self):
        db = self.db
        t = Ticket(store_id=self.ctx[1],created_by=7,name="Sample",address="Test",channel="DELIVERY",
                   status="READY",lines=[],fee=0,request_key=str(uuid4()))
        db.add(t)
        db.commit()
        assign = api.Dispatch(action="ASSIGNED",carrier="QA",tracking="123")
        with self.assertRaises(HTTPException):
            api.dispatch(t.id,assign,self.ctx)
        t.status = "COMPLETED"
        db.commit()
        api.dispatch(t.id,assign,self.ctx)
        with self.assertRaises(HTTPException):
            api.dispatch(t.id,api.Dispatch(action="DELIVERED"),self.ctx)
        api.dispatch(t.id,api.Dispatch(action="IN_TRANSIT"),self.ctx)
        api.dispatch(t.id,api.Dispatch(action="FAILED",note="Test"),self.ctx)
        add_employee(StaffForm(name="Driver",phone="1234567890",department="Dispatch",
            role="Delivery Executive",joined=api.today(),pay_type="DAILY",rate=1),self.ctx)
        employee = db.query(api.Employee).one()
        employee.user_id = 9
        db.commit()
        driver = (db,self.ctx[1],9,{"deliver"},employee)
        self.assertFalse(api.deliveries(Response(),driver)["rows"])
        api.dispatch(t.id,api.Dispatch(action="ASSIGNED",driver=employee.id),self.ctx)
        self.assertEqual(len(api.deliveries(Response(),driver)["rows"]),1)
        api.dispatch(t.id,api.Dispatch(action="IN_TRANSIT"),driver)
        api.dispatch(t.id,api.Dispatch(action="DELIVERED"),driver)
        self.assertFalse(api.deliveries(Response(),driver)["rows"])
        with self.assertRaises(HTTPException):
            api.dispatch(t.id,assign,self.ctx)
        with self.assertRaises(HTTPException):
            api.insights(Response(),self.month,driver)

    def test_forecast(self):
        self.f.receive("A",self.f.line())
        self.db.get(Medicine,1).prescription=False
        sales.register(*self.f.ctx,Register(action="OPEN",amount=0))
        order=sales.submit(*self.f.ctx,Basket(name="QA",request_key=uuid4(),channel="POS",
            lines=[dict(medicine_id=1,quantity=17)]),None,None)
        sales.settle(*self.f.ctx,order["id"],Payment(method="CASH"))
        self.db.commit()
        event=self.db.query(SaleEvent).filter_by(action="SALE").one()
        event.created_at=api.today()-timedelta(days=1)
        self.db.commit()
        result=api.insights(Response(),self.month,self.ctx)
        self.assertEqual(result["stock"][0]["forecast"],9)
        self.assertEqual(result["stock"][0]["shortage"],7)
        self.assertEqual(result["lots"][0]["quantity"],3)
        limited=api.insights(Response(),self.month,(*self.ctx[:3],{"insights"},None))
        self.assertIsNone(limited["totals"])
