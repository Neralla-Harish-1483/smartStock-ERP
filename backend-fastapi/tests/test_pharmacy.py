from uuid import uuid4
import unittest
from decimal import Decimal
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.databasemodels import general, manufacturer
from app.databasemodels.pharmacy_workforce import WORKFORCE_TABLES
from app.databasemodels.pharmacy_sales import SALES_TABLES
from app.databasemodels.pharmacy import TABLES, Batch, Movement
from app import db_models as models
from app.models.pharmacy import MedicineForm, SupplierForm, PurchaseForm, Receipt, Adjustment
from app.models.pharmacy import NewLocation, RackPosition, StockMove
from app.routes import pharmacy as api
from app.routes import pharmacy_sales as sales
from app.models.pharmacy_sales import Basket, Review, Register, Payment
from app.databasemodels.pharmacy_sales import Reviewer, Ticket, SaleEvent
from app.services import store_orders_service as orders
from app.services.pharmacy import today


class PharmacyTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        tables = [models.TRoles, models.TUsers, models.TStores, models.TMasterTypes, models.TMasters, models.TCategory,
                  models.TProducts, models.TStoreProducts, models.TStoreProductDetails,
                  models.TStoreCategories, models.TStoreOrders, models.TStoreOrderItems]
        models.Base.metadata.create_all(engine, tables=[m.__table__ for m in tables] + TABLES + SALES_TABLES + WORKFORCE_TABLES)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        self.store = models.TStores(store_name="Sample", store_code="RX", business_type=58,
                                    visible_to_customers=True, is_active=True, is_deleted=False)
        self.db.add_all([self.store,
                         models.TMasterTypes(master_type_id=18, master_type_name="Business Types"),
                         models.TMasters(master_id=58, master_type_id=18, master_name="Pharmacy", master_code="PHARMACY"),
                         models.TCategory(category_name="Example", category_type="General", is_active=True, is_deleted=False)])
        self.db.commit()
        self.user = SimpleNamespace(userid=7, role_id=1, role_master=SimpleNamespace(role_name="Admin"))
        self.ctx = (self.db, self.store, self.user)
        self.form = MedicineForm(
            product_name="Sample", generic_name="Example", manufacturer="Test",
            composition="Sample", strength="1 mg", dosage_form="Tablet", hsn="1234",
            storage="Test", units_per_strip=10, strips_per_box=5, alert_days=30,
            minimum_stock=2, category_id=self.data()["categories"][0]["store_category_id"],
            unit="Tablet", selling_price=3, mrp=4, gst_percentage=0, reorder_level=10,
            available_online=True)
        api.add_medicine(self.form, self.ctx)
        api.add_supplier(SupplierForm(code="A", name="Example", contact="Test", licence="Test"), self.ctx)
        api.purchase(PurchaseForm(reference="PO1", supplier_id=1, lines=[
            dict(medicine_id=1, pack="box", quantity=2, unit_cost="1.25")]), self.ctx)

    def data(self):
        return api.workspace(self.ctx)

    def line(self, number="A", quantity=2, days=10):
        return dict(medicine_id=1, number=number, pack="strip", quantity=quantity,
                    manufactured=today(), expires=today()+timedelta(days=days))

    def receive(self, invoice, *lines):
        api.receive(1, Receipt(invoice=invoice, batches=list(lines)), self.ctx)

    def adjust(self, action, **kwargs):
        api.adjust(1, Adjustment(action=action, reason="Test", **kwargs), self.ctx)

    def public(self):
        return orders.get_public_store_catalog("RX", self.db)["products"][0]

    def test_pack_conversion_partial_receipt_fefo_and_expiry(self):
        self.receive("INV1", self.line("B", 3, 90), self.line("A", 2, 5))
        snapshot = self.data()
        self.assertEqual(snapshot["purchases"][0]["lines"][0]["units"], 100)
        self.assertEqual(snapshot["purchases"][0]["lines"][0]["received"], 50)
        self.assertEqual(snapshot["batches"][0]["number"], "A")
        self.assertEqual(self.public()["available_quantity"], 50)
        self.assertEqual(self.public()["generic_name"], "Example")
        self.assertTrue(self.public()["prescription"])
        with patch("app.services.pharmacy.today", return_value=today()+timedelta(days=5)):
            self.assertEqual(self.public()["available_quantity"], 30)
            self.assertEqual(self.data()["medicines"][0]["expired"], 1)
            self.assertEqual(orders.get_owner_dashboard(self.store, 7, self.db)["pharmacy"]["expired"], 1)
        self.receive("INV2", self.line("C", 5))
        self.assertEqual(self.public()["available_quantity"], 100)

    def test_failed_receipt_rolls_back_all_lines_and_rejects_duplicates(self):
        with self.assertRaises(HTTPException):
            self.receive("INV", self.line(), self.line("B", 9))
        self.db.rollback()
        self.assertEqual(self.db.query(Batch).count(), 0)
        self.assertEqual(self.db.query(Movement).count(), 0)
        self.receive("INV", self.line())
        with self.assertRaises(HTTPException):
            self.receive("inv", self.line("B"))
        with self.assertRaises(HTTPException):
            self.receive("INV2", self.line("C", 1, 0))
        self.assertEqual(self.public()["available_quantity"], 20)

    def test_lot_recall_applies_across_receipts(self):
        self.receive("1", self.line())
        self.receive("2", self.line())
        self.adjust("QUARANTINE")
        self.assertEqual(self.public()["available_quantity"], 0)
        self.adjust("RELEASE")
        self.assertEqual(self.public()["available_quantity"], 40)
        self.adjust("RECALL")
        self.assertEqual(self.public()["available_quantity"], 0)
        with self.assertRaises(HTTPException):
            self.adjust("RELEASE")
        with self.assertRaises(HTTPException):
            self.receive("3", self.line())

    def test_quarantined_delivery_holds_prior_stock_and_prevents_relabelling(self):
        self.receive("1", self.line())
        self.receive("2", dict(self.line(), quarantine=True))
        self.assertEqual(self.public()["available_quantity"], 0)
        with self.assertRaises(HTTPException):
            api.edit_medicine(1, self.form.model_copy(update={"strength": "2 mg"}), self.ctx)
        self.adjust("RELEASE")
        self.assertEqual(self.public()["available_quantity"], 40)

    def test_returns_damage_temperature_and_cost(self):
        self.receive("1", self.line())
        self.adjust("DAMAGE", quantity=1)
        self.adjust("RETURN", quantity=3)
        self.adjust("TEMPERATURE", temperature=4)
        data = self.data()
        self.assertEqual(data["medicines"][0]["cost"], 20)
        self.assertEqual(data["movements"][0].temperature, 4)
        self.assertEqual(data["movements"][0].balance, 16)
        with self.assertRaises(HTTPException):
            self.adjust("DAMAGE", quantity=17)
        with self.assertRaises(HTTPException):
            api.cancel(1, self.ctx)

    def test_branch_and_inventory_guards(self):
        with self.assertRaises(HTTPException):
            api.rx.find(self.db, api.rx.Medicine, 99, 1)
        with self.assertRaises(HTTPException):
            orders.update_owner_inventory(self.store, 1, 500, 0, self.db)
        self.store.business_type = None
        self.db.commit()
        with self.assertRaises(HTTPException) as error:
            next(api.context("RX", self.user, self.db))
        self.assertEqual(error.exception.status_code, 403)

    def racks(self):
        self.receive("INV", self.line())
        api.create_location(NewLocation(code="a"), self.ctx)
        api.create_location(NewLocation(code="R03", parent_id=1, shelves=2, bins=4), self.ctx)
        return {loc.path: loc.id for loc in api.locations(None, self.ctx)["locations"]}

    def move(self, source, target, quantity):
        api.transfer(StockMove(batch_id=1, source_id=source, destination_id=target,
                               quantity=quantity, reason="Inventory check"), self.ctx)

    def test_locator_uses_the_product_image_and_disallows_direct_stock_edits(self):
        orders.update_owner_product(self.store, 1, {"image_url": "/uploads/products/sample.png"},
                                    self.user, self.db)
        result = api.locations(1, self.ctx)
        self.assertEqual(result["medicines"][0]["image"], "/uploads/products/sample.png")
        with self.assertRaises(HTTPException):
            orders.update_owner_product(self.store, 1, {"product_name": "Other"}, self.user, self.db)

    def test_split_move_and_loss_conserve_stock(self):
        nodes = self.racks()
        first, second = nodes["A/R03/S02/B04"], nodes["A/R03/S01/B01"]
        self.move(None, first, 15)
        self.move(first, second, 5)
        self.move(second, None, 1)
        data = api.locations(1, self.ctx)
        self.assertEqual({x["bin_id"]: x["quantity"] for x in data["stock"]},
                         {None: 6, first: 10, second: 4})
        self.assertEqual(self.public()["available_quantity"], 20)
        with self.assertRaises(HTTPException):
            self.adjust("RETURN", quantity=7)
        self.adjust("DAMAGE", source_id=first, quantity=3)
        self.adjust("RETURN", source_id=second, quantity=4)
        self.assertEqual(self.public()["available_quantity"], 13)
        snapshot = api.locations(None, self.ctx)
        self.assertEqual(sum(s["quantity"] for s in snapshot["stock"]), 13)
        self.assertEqual(len(snapshot["history"]), 5)
        self.assertEqual(snapshot["history"][0]["action"], "RETURN")
        self.assertEqual(len(self.data()["batches"][0]["sources"]), 2)

    def test_rack_validation_and_branch_isolation(self):
        nodes = self.racks()
        key = nodes["A/R03/S02/B04"]
        with self.assertRaises(HTTPException):
            self.move(None, nodes["A/R03/S02"], 1)
        with self.assertRaises(HTTPException):
            self.move(None, key, 21)
        with self.assertRaises(HTTPException):
            self.move(key, key, 1)
        with self.assertRaises(HTTPException):
            api.create_location(NewLocation(code="A"), self.ctx)
        self.db.add(api.racks.Location(store_id=2, created_by=7, code="B1", kind="bin", path="Z/R/S/B1"))
        self.db.commit()
        foreign = self.db.query(api.racks.Location).filter_by(store_id=2).one()
        with self.assertRaises(HTTPException):
            self.move(None, foreign.id, 1)
        self.assertEqual(len(api.locations(None, self.ctx)["history"]), 0)
        self.assertEqual(api.locations(123, self.ctx)["stock"], [])
        self.assertEqual(self.public()["available_quantity"], 20)

    def test_rack_positions_swap_without_changing_labels(self):
        nodes = self.racks()
        api.create_location(NewLocation(code="R04", parent_id=nodes["A"]), self.ctx)
        rack = nodes["A/R03"]
        other = self.db.query(api.racks.Location).filter_by(code="R04").one().id
        for key, position in [(rack, 3), (other, 4), (rack, 4)]:
            api.layout(RackPosition(rack_id=key, position=position), self.ctx)
        positions = {n.path: n.position for n in api.locations(None, self.ctx)["locations"]}
        self.assertEqual(positions["A/R03"], 4)
        self.assertEqual(positions["A/R04"], 3)

    def test_holds_apply_to_all_bins(self):
        nodes = self.racks()
        self.move(None, nodes["A/R03/S01/B01"], 10)
        self.adjust("QUARANTINE")
        self.move(None, nodes["A/R03/S02/B04"], 10)
        self.assertTrue(all(not s["eligible"] for s in api.locations(None, self.ctx)["stock"]))
        self.assertEqual(self.public()["available_quantity"], 0)

    def sale(self, rx=False, count=1, preferred=None):
        self.receive("A", self.line("LATE", 2, 100), self.line("EARLY", 1, 5))
        if not rx:
            api.edit_medicine(1, self.form.model_copy(update={"prescription": False}), self.ctx)
        sales.counter(Register(action="OPEN", amount="100"), self.ctx)
        basket = Basket(name="Example", mobile="9000000000", channel="POS", request_key=uuid4(),
                        lines=[dict(medicine_id=1, quantity=count, pack="strip", batch_id=preferred)])
        return basket, (b"sample" if rx else None), ("image/png" if rx else None)

    def test_reviewer_grants_require_admin_branch_access_and_no_self_grant(self):
        self.db.add(models.TRoles(role_id=9, role_name="SHOP_OWNER"))
        self.db.add(models.TUsers(userid=19, username="staff@example.test", firstname="Test",
                                  password="unused", role_id=9, isactive=True, status=True))
        self.db.commit()
        assignment = sales.ReviewerAssignment(username="staff@example.test", registration="TEST",
                                              valid_until=today(), verified=True)
        with self.assertRaises(HTTPException):
            sales.assign_reviewer(assignment, self.ctx)
        self.store.store_manager_id = 19
        self.db.commit()
        with self.assertRaises(HTTPException):
            sales.assign_reviewer(assignment, (self.db,self.store,SimpleNamespace(userid=19, role_id=1)))
        with self.assertRaises(HTTPException):
            sales.assign_reviewer(assignment, (self.db,self.store,SimpleNamespace(userid=19, role_id=9)))
        sales.assign_reviewer(assignment, self.ctx)
        self.assertTrue(sales.sales.reviewer(self.db, 1, 19))
        sales.revoke_reviewer(1, self.ctx)
        self.assertFalse(sales.sales.reviewer(self.db, 1, 19))

    def test_counter_required_and_manager_discount_denied(self):
        key = sales.hold(self.ctx, self.sale())["id"]
        manager = SimpleNamespace(userid=7, role_id=3, role_master=SimpleNamespace(role_name="Manager"))
        with self.assertRaises(HTTPException):
            sales.pay(key, Payment(method="CASH", discount=1), (self.db,self.store,manager))
        sales.counter(Register(action="CLOSE", amount=100), self.ctx)
        with self.assertRaises(HTTPException):
            sales.pay(key, Payment(method="CASH"), self.ctx)
        self.assertEqual(self.public()["available_quantity"], 30)

    def test_checkout_fefo_and_duplicate_settlement(self):
        payload = self.sale(count=2)
        key = sales.hold(self.ctx, payload)["id"]
        self.assertEqual(sales.hold(self.ctx, payload)["id"], key)
        self.assertEqual(self.public()["available_quantity"], 30)
        payment = Payment(method="CASH", discount="3")
        invoice = sales.pay(key, payment, self.ctx)
        self.assertEqual(invoice["total"], "57.00")
        self.assertEqual([b["number"] for b in invoice["lines"][0]["batches"]], ["EARLY", "LATE"])
        self.assertEqual(self.public()["available_quantity"], 10)
        with self.assertRaises(HTTPException):
            sales.pay(key, payment, self.ctx)
        self.assertEqual(self.db.query(models.TStoreOrders).count(), 1)
        result = sales.counter(Register(action="CLOSE", amount=157), self.ctx)
        self.assertEqual(result["expected"], 157)

    def test_pharmacist_required_and_review_is_one_use(self):
        payload = self.sale(rx=True)
        with self.assertRaises(HTTPException):
            sales.hold(self.ctx, (payload[0], None, None))
        key = sales.hold(self.ctx, payload)["id"]
        approval = Review(decision="APPROVE", note="Test review", valid_until=today())
        with self.assertRaises(HTTPException):
            sales.pay(key, Payment(method="CARD"), self.ctx)
        with self.assertRaises(HTTPException):
            sales.image(key, self.ctx)
        with self.assertRaises(HTTPException):
            sales.review(key, approval, self.ctx)
        self.db.add(Reviewer(store_id=1, user_id=7, registration="Test", valid_until=today(),
                             active=True, created_by=2))
        self.db.commit()
        with self.assertRaises(HTTPException):
            sales.review(key, approval, self.ctx)
        self.assertEqual(sales.image(key, self.ctx).body, b"sample")
        sales.review(key, approval, self.ctx)
        with self.assertRaises(HTTPException):
            sales.review(key, approval, self.ctx)
        with patch("app.services.pharmacy_sales.today", return_value=today()+timedelta(days=1)):
            with self.assertRaises(HTTPException):
                sales.pay(key, Payment(method="CARD"), self.ctx)
        sales.pay(key, Payment(method="CARD"), self.ctx)
        self.assertEqual(self.public()["available_quantity"], 20)

    def test_batch_blocks_after_hold_roll_back_order_and_deductions(self):
        key = sales.hold(self.ctx, self.sale(count=2))["id"]
        self.adjust("RECALL")
        with self.assertRaises(HTTPException):
            sales.pay(key, Payment(method="CASH"), self.ctx)
        self.assertEqual(self.db.query(models.TStoreOrders).count(), 0)
        self.assertEqual(self.public()["available_quantity"], 10)
        self.assertEqual(self.db.get(Ticket, key).status, "READY")

    def test_credit_collection_and_refund_excludes_returned_stock(self):
        key = sales.hold(self.ctx, self.sale(preferred=1))["id"]
        invoice = sales.pay(key, Payment(method="CREDIT"), self.ctx)
        self.assertEqual(invoice["lines"][0]["batches"][0]["number"], "LATE")
        sales.collect(key, Payment(method="CASH"), self.ctx)
        sales.change(key, "refund", sales.Reason(note="Test return"), self.ctx)
        self.assertEqual(self.public()["available_quantity"], 20)
        self.assertEqual(self.db.get(Ticket, key).status, "REFUNDED")
        self.assertEqual(sales.counter(Register(action="CLOSE", amount=100), self.ctx)["expected"], 100)

    def test_online_customer_scope_and_rack_deduction(self):
        basket, _, _ = self.sale()
        api.create_location(NewLocation(code="A"), self.ctx)
        api.create_location(NewLocation(code="R", parent_id=1, shelves=1, bins=1), self.ctx)
        api.transfer(StockMove(batch_id=2, destination_id=4, quantity=6, reason="Test"), self.ctx)
        self.store.accept_online_orders = self.store.pickup_available = True
        self.db.commit()
        online = (self.db, self.store, SimpleNamespace(customer_id=81, mobile="9000000000"))
        key = sales.order(online, (basket.model_copy(update={"channel": "PICKUP"}), None, None))["id"]
        self.assertEqual(sales.history(sales.Response(), online)[0]["id"], key)
        self.assertEqual(sales.history(sales.Response(), (self.db,self.store,SimpleNamespace(customer_id=82))), [])
        sales.pay(key, Payment(method="UPI"), self.ctx)
        self.assertEqual(self.public()["available_quantity"], 20)
        self.assertFalse(any(s["bin_id"] for s in api.locations(None, self.ctx)["stock"]))

    def test_update_and_cancellation(self):
        api.edit_medicine(1, self.form.model_copy(update={"selling_price": Decimal("2")}), self.ctx)
        self.assertEqual(self.public()["selling_price"], 2)
        with self.assertRaises(HTTPException):
            api.edit_medicine(1, self.form.model_copy(update={"units_per_strip": 2}), self.ctx)
        api.cancel(1, self.ctx)
        with self.assertRaises(HTTPException):
            self.receive("1", self.line())
