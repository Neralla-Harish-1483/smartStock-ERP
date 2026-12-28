import unittest
from decimal import Decimal
from types import SimpleNamespace

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.databasemodels import general as _general_models
from app.databasemodels import manufacturer as _manufacturer_models
from app.databasemodels.pharmacy_workforce import WORKFORCE_TABLES
from app.databasemodels.pharmacy_sales import SALES_TABLES
from app.databasemodels.pharmacy import TABLES
from app.databasemodels.pharmacy_categories import PharmacyCategory
from app.db_models import (
    Base,
    TMasters,
    TMasterTypes,
    TCategory,
    TProducts,
    TStoreOrderItems,
    TStoreOrders,
    TStoreCategories,
    TStoreProductDetails,
    TStoreProducts,
    TStores,
)
from app.models.store_orders import (
    CustomerStoreOrderRequest,
    PosStoreOrderRequest,
    StoreCategoryCreateRequest,
    StoreOrderItemRequest,
    StoreProductCreateRequest,
)
from app.services.store_orders_service import (
    create_customer_order,
    create_owner_category,
    create_owner_product,
    create_pos_order,
    delete_owner_category,
    delete_owner_product,
    get_owner_catalog,
    get_owner_customers,
    get_owner_dashboard,
    get_owner_inventory,
    get_owner_reports,
    get_owner_settings,
    get_owner_stores,
    get_owner_store,
    get_public_customer_order,
    get_public_store_catalog,
    update_owner_category,
    update_owner_product,
    update_owner_inventory,
    update_owner_settings,
    update_customer_order_status,
)


class StoreOrderTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        Base.metadata.create_all(
            self.engine,
            tables=[
                *TABLES, *SALES_TABLES, *WORKFORCE_TABLES,
                PharmacyCategory.__table__,
                TMasterTypes.__table__, TMasters.__table__,
                TStores.__table__,
                TCategory.__table__,
                TProducts.__table__,
                TStoreProducts.__table__,
                TStoreCategories.__table__,
                TStoreProductDetails.__table__,
                TStoreOrders.__table__,
                TStoreOrderItems.__table__,
            ],
        )
        self.session = sessionmaker(bind=self.engine)()
        self.store = TStores(
            store_id=1,
            store_name="Test Store",
            store_code="STR00001",
            pickup_available=True,
            accept_online_orders=True,
            visible_to_customers=True,
            is_active=True,
            is_deleted=False,
        )
        self.product = TProducts(
            product_id=1,
            product_name="Test Product",
            product_code="PRD-0001",
            sku="SKU-0001",
            selling_price=Decimal("10.00"),
            category_id=1,
            gst_percentage=Decimal("5.00"),
            tax_inclusive=False,
            available_online=True,
            status="active",
            is_deleted=False,
        )
        self.category = TCategory(
            category_id=1,
            category_name="Grocery",
            category_type="General",
            is_active=True,
            is_deleted=False,
        )
        self.inventory = TStoreProducts(
            store_id=1,
            product_id=1,
            stock_quantity=Decimal("10"),
            reserved_quantity=Decimal("0"),
            available_quantity=Decimal("10"),
            reorder_level=Decimal("2"),
            is_active=True,
            is_deleted=False,
        )
        self.session.add_all(
            [self.store, self.category, self.product, self.inventory]
        )
        self.session.commit()
        self.user = SimpleNamespace(userid=7)

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def test_pharmacy_is_resolved_by_code_and_blocks_unverified_sales(self):
        self.session.add(TMasterTypes(master_type_id=18, master_type_name="Business Types"))
        self.session.add(TMasters(master_id=99, master_type_id=18, master_name="Pharmacy", master_code="PHARMACY"))
        self.store.business_type = 99
        self.session.commit()
        public = get_public_store_catalog(self.store.store_code, self.session)["store"]
        self.assertEqual(public["business_type_code"], "PHARMACY")
        self.assertFalse(public["accept_online_orders"])
        owner = SimpleNamespace(role_id=1, role_master=SimpleNamespace(role_name="Admin"), userid=1)
        self.assertEqual(get_owner_stores(owner, self.session)[0]["business_type_code"], "PHARMACY")
        metrics = get_owner_dashboard(self.store, 7, self.session)["pharmacy"]
        self.assertEqual(metrics["products"], 1)
        self.assertEqual(metrics["today_sales"], 0)
        for create, args in [(create_customer_order, (self.session,)), (create_pos_order, (owner, self.session))]:
            with self.assertRaises(HTTPException) as error:
                create(self.store, SimpleNamespace(), *args)
            self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(self.session.query(TStoreOrders).count(), 0)

    def test_owner_cannot_select_another_branch(self):
        owner = SimpleNamespace(role_id=9, userid=3, username="owner@example.test",
                                role_master=SimpleNamespace(role_name="SHOP OWNER"))
        self.store.owner_email = owner.username
        self.session.add(TStores(store_id=2, store_name="Other", store_code="OTHER",
                                 owner_email="other@example.test", is_active=True, is_deleted=False))
        self.session.commit()
        self.assertEqual(get_owner_store(self.store.store_code, owner, self.session).store_id, 1)
        with self.assertRaises(HTTPException) as denied:
            get_owner_store("OTHER", owner, self.session)
        self.assertEqual(denied.exception.status_code, 403)

    def test_retail_keeps_existing_checkout(self):
        self.session.add(TMasterTypes(master_type_id=18, master_type_name="Business Types"))
        self.session.add(TMasters(master_id=55, master_type_id=18, master_name="Retail", master_code="RETAIL"))
        self.store.business_type = 55
        self.session.commit()
        public = get_public_store_catalog(self.store.store_code, self.session)["store"]
        self.assertEqual(public["business_type_code"], "RETAIL")
        self.assertTrue(public["accept_online_orders"])
        self.assertNotIn("pharmacy", get_owner_dashboard(self.store, 7, self.session))

    def test_customer_pickup_order_reserves_stock_and_completion_deducts_it(self):
        response = create_customer_order(
            self.store,
            CustomerStoreOrderRequest(
                customer_name="Customer",
                customer_mobile="1234567890",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("2"))],
            ),
            self.session,
        )

        self.assertEqual(response["status"], "NEW")
        self.assertEqual(response["total_amount"], 21.0)
        order = get_public_customer_order(
            self.store,
            response["order_number"],
            "1234567890",
            self.session,
        )
        self.assertEqual(order["status"], "NEW")
        self.assertEqual(order["items"][0]["product_name"], "Test Product")
        catalog = get_public_store_catalog("STR00001", self.session)
        self.assertEqual(catalog["products"][0]["units_sold"], 2)

        with self.assertRaises(HTTPException) as error:
            get_public_customer_order(
                self.store,
                response["order_number"],
                "0987654321",
                self.session,
            )
        self.assertEqual(error.exception.status_code, 404)

        self.session.refresh(self.inventory)
        self.assertEqual(self.inventory.available_quantity, Decimal("8.000"))
        self.assertEqual(self.inventory.reserved_quantity, Decimal("2.000"))
        self.assertEqual(self.inventory.stock_quantity, Decimal("10.000"))

        update_customer_order_status(
            self.store,
            response["order_id"],
            "COMPLETED",
            self.session,
            payment_method="UPI",
        )

        self.session.refresh(self.inventory)
        order = self.session.get(TStoreOrders, response["order_id"])
        self.assertEqual(order.status, "COMPLETED")
        self.assertEqual(order.payment_status, "PAID")
        self.assertEqual(order.payment_method, "UPI")
        self.assertEqual(self.inventory.reserved_quantity, Decimal("0.000"))
        self.assertEqual(self.inventory.stock_quantity, Decimal("8.000"))
        self.assertEqual(
            get_public_store_catalog("STR00001", self.session)["products"][0][
                "units_sold"
            ],
            2,
        )
        dashboard = get_owner_dashboard(self.store, 7, self.session)
        self.assertEqual(dashboard["order_count"], 1)
        self.assertEqual(dashboard["pending_order_count"], 0)
        self.assertEqual(dashboard["top_products"][0]["product_name"], "Test Product")

    def test_pos_discount_and_tax_are_calculated_server_side(self):
        from types import SimpleNamespace

        user = SimpleNamespace(userid=7)
        response = create_pos_order(
            self.store,
            PosStoreOrderRequest(
                customer_name="Walk-in",
                discount_amount=Decimal("2.00"),
                payment_method="UPI",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("2"))],
            ),
            user,
            self.session,
        )

        self.assertEqual(response["subtotal"], 20.0)
        self.assertEqual(response["discount_amount"], 2.0)
        self.assertEqual(response["tax_amount"], 0.9)
        self.assertEqual(response["total_amount"], 18.9)
        self.session.refresh(self.inventory)
        self.assertEqual(self.inventory.available_quantity, Decimal("8.000"))
        self.assertEqual(self.inventory.stock_quantity, Decimal("8.000"))

    def test_customer_order_idempotency_replays_the_same_order(self):
        request = CustomerStoreOrderRequest(
            customer_name="Customer",
            customer_mobile="1234567890",
            items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("2"))],
        )
        first = create_customer_order(self.store, request, self.session, idempotency_key="store-order-123")
        replay = create_customer_order(self.store, request, self.session, idempotency_key="store-order-123")
        self.assertEqual(replay["order_id"], first["order_id"])
        self.assertEqual(self.session.query(TStoreOrders).count(), 1)
        self.session.refresh(self.inventory)
        self.assertEqual(self.inventory.available_quantity, Decimal("8.000"))

    def test_customer_order_idempotency_rejects_changed_payload(self):
        first_request = CustomerStoreOrderRequest(
            customer_name="Customer",
            customer_mobile="1234567890",
            items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("1"))],
        )
        second_request = CustomerStoreOrderRequest(
            customer_name="Customer",
            customer_mobile="1234567890",
            items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("2"))],
        )
        create_customer_order(self.store, first_request, self.session, idempotency_key="store-order-456")
        with self.assertRaises(HTTPException) as error:
            create_customer_order(self.store, second_request, self.session, idempotency_key="store-order-456")
        self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(self.session.query(TStoreOrders).count(), 1)

    def test_order_rejects_quantity_above_available_stock(self):
        request = CustomerStoreOrderRequest(
            customer_name="Customer",
            customer_mobile="1234567890",
            items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("11"))],
        )

        with self.assertRaises(HTTPException) as error:
            create_customer_order(self.store, request, self.session)

        self.assertEqual(error.exception.status_code, 409)
        self.session.refresh(self.inventory)
        self.assertEqual(self.inventory.available_quantity, Decimal("10.000"))

    def test_public_catalog_only_shows_online_products_for_visible_stores(self):
        catalog = get_public_store_catalog("STR00001", self.session)
        self.assertEqual(len(catalog["products"]), 1)
        self.assertEqual(catalog["products"][0]["category_name"], "Grocery")
        self.assertEqual(catalog["products"][0]["units_sold"], 0)

        self.product.available_online = False
        self.session.commit()
        catalog = get_public_store_catalog("STR00001", self.session)
        self.assertEqual(catalog["products"], [])

        self.store.visible_to_customers = False
        self.session.commit()
        with self.assertRaises(HTTPException) as error:
            get_public_store_catalog("STR00001", self.session)
        self.assertEqual(error.exception.status_code, 404)

    def test_public_catalog_includes_store_categories_without_online_products(self):
        get_owner_catalog(self.store, self.session)
        create_owner_category(
            self.store,
            StoreCategoryCreateRequest(category_name="Seasonal"),
            self.user,
            self.session,
        )

        catalog = get_public_store_catalog("STR00001", self.session)
        categories = {item["name"]: item["product_count"] for item in catalog["categories"]}
        self.assertEqual(categories["Grocery"], 1)
        self.assertEqual(categories["Seasonal"], 0)

    def test_cancelling_pickup_order_releases_reserved_stock(self):
        response = create_customer_order(
            self.store,
            CustomerStoreOrderRequest(
                customer_name="Customer",
                customer_mobile="1234567890",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("2"))],
            ),
            self.session,
        )

        update_customer_order_status(
            self.store,
            response["order_id"],
            "CANCELLED",
            self.session,
        )

        self.session.refresh(self.inventory)
        order = self.session.get(TStoreOrders, response["order_id"])
        self.assertEqual(order.status, "CANCELLED")
        self.assertEqual(self.inventory.available_quantity, Decimal("10.000"))
        self.assertEqual(self.inventory.reserved_quantity, Decimal("0.000"))
        self.assertEqual(self.inventory.stock_quantity, Decimal("10.000"))
        self.assertEqual(
            get_public_store_catalog("STR00001", self.session)["products"][0][
                "units_sold"
            ],
            0,
        )

    def test_shop_owner_role_can_list_its_assigned_stores(self):
        class StoreQuery:
            def filter(self, *conditions):
                return self

            def order_by(self, *columns):
                return self

            def all(self):
                return [self.store]

        class StoreDatabase:
            def __init__(self, store):
                self.query_result = StoreQuery()
                self.query_result.store = store

            def query(self, model):
                self.asserted_model = model
                return self.query_result

        user = SimpleNamespace(
            userid=7,
            username="owner@example.test",
            role_id=9,
            role_master=SimpleNamespace(role_name="SHOP_OWNER"),
        )
        store = SimpleNamespace(
            store_id=1,
            store_code="STR00001",
            display_name="Demo",
            store_name="Demo",
            pickup_available=True,
        )
        response = get_owner_stores(user, StoreDatabase(store))

        self.assertEqual(response[0]["store_code"], "STR00001")

    def test_owner_inventory_updates_keep_reserved_stock_unavailable(self):
        self.inventory.stock_quantity = Decimal("8")
        self.inventory.reserved_quantity = Decimal("2")
        self.inventory.available_quantity = Decimal("6")
        self.session.commit()

        update_owner_inventory(
            self.store,
            1,
            Decimal("10"),
            Decimal("3"),
            self.session,
        )

        self.session.refresh(self.inventory)
        self.assertEqual(self.inventory.stock_quantity, Decimal("10"))
        self.assertEqual(self.inventory.available_quantity, Decimal("8"))
        self.assertEqual(self.inventory.reorder_level, Decimal("3"))

        with self.assertRaises(HTTPException) as error:
            update_owner_inventory(
                self.store,
                1,
                Decimal("1"),
                Decimal("0"),
                self.session,
            )
        self.assertEqual(error.exception.status_code, 409)

    def test_customers_reports_and_settings_are_store_scoped(self):
        create_pos_order(
            self.store,
            PosStoreOrderRequest(
                customer_name="Returning customer",
                customer_mobile="1234567890",
                payment_method="CASH",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("1"))],
            ),
            SimpleNamespace(userid=7),
            self.session,
        )

        customers = get_owner_customers(self.store, self.session)
        self.assertEqual(len(customers), 1)
        self.assertEqual(customers[0]["order_count"], 1)
        self.assertEqual(customers[0]["customer_mobile"], "1234567890")

        reports = get_owner_reports(self.store, 7, self.session)
        self.assertEqual(reports["order_count"], 1)
        self.assertEqual(reports["items_sold"], 1)
        self.assertEqual(reports["payment_sales"][0]["payment_method"], "CASH")

        updated = update_owner_settings(
            self.store,
            {"display_name": "Updated Store", "pickup_available": False},
            self.session,
        )
        self.assertEqual(updated["display_name"], "Updated Store")
        self.assertFalse(updated["pickup_available"])
        self.assertEqual(get_owner_settings(self.store)["store_code"], "STR00001")

    def test_owner_edits_products_and_categories_only_for_assigned_store(self):
        other_store = TStores(
            store_id=2,
            store_name="Other Store",
            store_code="STR00002",
            is_active=True,
            is_deleted=False,
        )
        other_inventory = TStoreProducts(
            store_id=2,
            product_id=self.product.product_id,
            stock_quantity=Decimal("4"),
            reserved_quantity=Decimal("0"),
            available_quantity=Decimal("4"),
            reorder_level=Decimal("1"),
            is_active=True,
            is_deleted=False,
        )
        self.session.add_all([other_store, other_inventory])
        self.session.commit()

        own_catalog = get_owner_catalog(self.store, self.session)
        other_catalog = get_owner_catalog(other_store, self.session)
        own_category_id = own_catalog["categories"][0]["store_category_id"]

        update_owner_category(
            self.store,
            own_category_id,
            {"category_name": "Local Grocery"},
            self.user,
            self.session,
        )
        update_owner_product(
            self.store,
            self.product.product_id,
            {
                "product_name": "Store One Product",
                "selling_price": Decimal("12.00"),
            },
            self.user,
            self.session,
        )
        own_bill = create_pos_order(
            self.store,
            PosStoreOrderRequest(
                payment_method="CASH",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("1"))],
            ),
            self.user,
            self.session,
        )
        other_bill = create_pos_order(
            other_store,
            PosStoreOrderRequest(
                payment_method="CASH",
                items=[StoreOrderItemRequest(product_id=1, quantity=Decimal("1"))],
            ),
            self.user,
            self.session,
        )

        self.session.refresh(self.product)
        self.assertEqual(self.product.product_name, "Test Product")
        self.assertEqual(self.product.selling_price, Decimal("10.00"))
        self.assertEqual(own_bill["total_amount"], 12.6)
        self.assertEqual(other_bill["total_amount"], 10.5)
        own_catalog = get_owner_catalog(self.store, self.session)
        other_catalog = get_owner_catalog(other_store, self.session)
        self.assertEqual(own_catalog["products"][0]["product_name"], "Store One Product")
        self.assertEqual(own_catalog["products"][0]["selling_price"], 12.0)
        self.assertEqual(own_catalog["products"][0]["category_name"], "Local Grocery")
        self.assertEqual(other_catalog["products"][0]["product_name"], "Test Product")
        self.assertEqual(other_catalog["products"][0]["selling_price"], 10.0)
        self.assertEqual(other_catalog["products"][0]["category_name"], "Grocery")

    def test_owner_can_create_and_soft_delete_store_only_products_and_categories(self):
        category = create_owner_category(
            self.store,
            StoreCategoryCreateRequest(category_name="Seasonal"),
            self.user,
            self.session,
        )
        product = create_owner_product(
            self.store,
            StoreProductCreateRequest(
                product_name="Local Mango Box",
                category_id=category["store_category_id"],
                barcode="LOCAL-0001",
                selling_price=Decimal("25.00"),
                opening_stock=Decimal("6"),
            ),
            self.user,
            self.session,
        )

        backing_product = self.session.get(TProducts, product["product_id"])
        self.assertTrue(backing_product.is_store_local)
        self.assertIn(
            product["product_id"],
            [item["product_id"] for item in get_owner_catalog(self.store, self.session)["products"]],
        )
        with self.assertRaises(HTTPException) as error:
            delete_owner_category(
                self.store, category["store_category_id"], self.session
            )
        self.assertEqual(error.exception.status_code, 409)

        delete_owner_product(self.store, product["product_id"], self.session)
        delete_owner_category(self.store, category["store_category_id"], self.session)

        self.session.refresh(backing_product)
        self.assertFalse(backing_product.is_deleted)
        self.assertNotIn(
            product["product_id"],
            [item["product_id"] for item in get_owner_catalog(self.store, self.session)["products"]],
        )
        self.assertNotIn(
            category["store_category_id"],
            [
                item["store_category_id"]
                for item in get_owner_catalog(self.store, self.session)["categories"]
            ],
        )


if __name__ == "__main__":
    unittest.main()
