import unittest
from datetime import datetime
from unittest.mock import patch

import bcrypt

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.databasemodels import general as _general_models
from app.databasemodels import manufacturer as _manufacturer_models
from app.db_models import (
    Base,
    TMasterTypes,
    TMasters,
    TRoles,
    TStoreOnboardingHistory,
    TStoreOnboardingRequest,
    TStores,
    TUsers,
    TWarehouse,
)
from app.models.storesModels.stores import (
    CreateRequestResponse,
    DeleteStoreRequest,
    UpdateStoreRequest,
)
from app.services.stores_service import create_store, delete_store, update_store


def payload(**overrides):
    data = {
        "store_name": "Test Store",
        "store_code": "TS-1",
        "store_type": "Retail Store",
        "warehouse_id": 1,
        "contact_person": "",
        "contact_number": "",
        "address_line1": "Main Road",
        "owner_name": "Ravi Kumar",
        "owner_email": "ravi@example.com",
        "owner_mobile": "9000000002",
        "city": "Proddatur",
        "state": "Andhra Pradesh",
        "country": "India",
        "pincode": "516360",
        "latitude": 14.75,
        "longitude": "",
        "opening_time": "",
        "closing_time": None,
        "payment_methods": ["Cash", "UPI"],
        "created_by": 1,
        "created_date": datetime(2026, 1, 1),
    }
    data.update(overrides)
    return data


class StoreCrudTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        Base.metadata.create_all(
            self.engine,
            tables=[
                TMasterTypes.__table__,
                TMasters.__table__,
                TWarehouse.__table__,
                TRoles.__table__,
                TUsers.__table__,
                TStores.__table__,
                TStoreOnboardingRequest.__table__,
                TStoreOnboardingHistory.__table__,
            ],
        )
        self.db = sessionmaker(bind=self.engine)()
        self.db.execute(
            TWarehouse.__table__.insert().values(
                warehouse_id=1,
                warehouse_name="Main",
                warehouse_code="W1",
                warehouse_type="Main",
                address_line1="Main Road",
                city="Proddatur",
                state="Andhra Pradesh",
                pincode="516360",
            )
        )
        self.db.add(TMasterTypes(master_type_id=18, master_type_name="Business Types"))
        self.db.add(TMasters(master_id=58, master_type_id=18, master_name="Pharmacy", master_code="PHARMACY"))
        self.db.add(TRoles(role_id=9, role_name="SHOP_OWNER"))
        self.db.add(TRoles(role_id=2, role_name="Admin"))
        self.db.commit()
        # Never send real mail from tests
        patcher = patch("app.services.stores_service.send_store_onboarded_email", return_value=True)
        self.send_mail = patcher.start()
        self.addCleanup(patcher.stop)

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def create(self, **overrides):
        data = payload(**overrides)
        request = TStoreOnboardingRequest(
            request_number=f"SOR-{self.db.query(TStoreOnboardingRequest).count() + 1}",
            warehouse_id=1, requested_by=1, created_by=1, request_status="5",
            store_name=data["store_name"], store_type=data["store_type"],
            business_type=58, contact_person=data["owner_name"], contact_number=data["owner_mobile"],
            address_line1=data["address_line1"], city=data["city"], state=data["state"],
        )
        self.db.add(request)
        self.db.commit()
        return create_store(CreateRequestResponse(
            request_id=request.request_id, request_number=request.request_number, modified_by=1, **data
        ), self.db)

    def test_create_without_onboarding_request_is_rejected(self):
        result = create_store(CreateRequestResponse(**payload()), self.db)
        self.assertFalse(result["status"])
        self.assertEqual(self.db.query(TStores).count(), 0)

    def test_create_preserves_approved_pharmacy(self):
        result = self.create()
        self.assertTrue(result["status"], result)
        store = self.db.get(TStores, result["store_id"])
        self.assertEqual(store.store_code, "TS-1")
        self.assertEqual(store.payment_methods, "Cash,UPI")
        self.assertEqual(store.latitude, "14.75")
        self.assertEqual(store.request_id, 1)
        self.assertEqual(store.business_type, 58)

    def test_create_generates_code_when_missing(self):
        self.assertEqual(self.create(store_code=None)["store_code"], "STR-00001")

    def test_create_rejects_duplicates_and_unknown_warehouse(self):
        self.create()
        self.assertFalse(self.create(store_code="TS-2")["status"])
        self.assertFalse(self.create(store_name="Other")["status"])
        self.assertFalse(
            self.create(store_name="Other", store_code="TS-2", warehouse_id=99)["status"]
        )

    def test_create_adds_owner_login_and_sends_mail(self):
        result = self.create()
        owner = self.db.query(TUsers).one()
        self.assertEqual(result["owner_userid"], owner.userid)
        self.assertEqual(owner.username, "ravi@example.com")
        self.assertEqual((owner.firstname, owner.lastname), ("Ravi", "Kumar"))
        self.assertEqual((owner.role_id, owner.warehouse_id), (9, 1))
        self.assertTrue(bcrypt.checkpw(b"Test@123", owner.password.encode()))
        self.send_mail.assert_called_once_with(
            recipient_email="ravi@example.com",
            owner_name="Ravi Kumar",
            store_name="Test Store",
            store_code="TS-1",
            temporary_password="Test@123",
        )

    def test_second_store_reuses_owner_and_keeps_password(self):
        self.create()
        owner = self.db.query(TUsers).one()
        owner.password = "changed-by-owner"
        self.db.commit()
        result = self.create(store_name="Second", store_code="TS-2", owner_email="RAVI@example.com")
        self.assertTrue(result["status"], result)
        self.assertFalse(result["owner_created"])
        self.assertEqual(self.db.query(TUsers).one().password, "changed-by-owner")
        self.assertIsNone(self.send_mail.call_args.kwargs["temporary_password"])

    def test_owner_problems_save_nothing_and_send_nothing(self):
        self.db.add(TUsers(username="admin@example.com", firstname="A", password="x", role_id=2))
        self.db.commit()
        for email in ("", "not-an-email", "admin@example.com"):
            self.assertFalse(self.create(owner_email=email)["status"], email)
        self.assertEqual(self.db.query(TStores).count(), 0)
        self.assertEqual(self.db.query(TUsers).count(), 1)
        self.send_mail.assert_not_called()

    def test_mail_failure_keeps_store_and_owner(self):
        self.send_mail.return_value = False
        result = self.create()
        self.assertTrue(result["status"])
        self.assertFalse(result["email_sent"])
        self.assertIn("could not be sent", result["message"])
        self.assertEqual(self.db.query(TStores).count(), 1)
        self.assertEqual(self.db.query(TUsers).count(), 1)

    def test_update(self):
        store_id = self.create()["store_id"]
        result = update_store(
            UpdateStoreRequest(store_id=store_id, **payload(city="Kadapa", is_active=False)),
            self.db,
        )
        self.assertTrue(result["status"], result)
        store = self.db.get(TStores, store_id)
        self.assertEqual(store.city, "Kadapa")
        self.assertEqual(store.business_type, 58)
        self.assertFalse(store.is_active)

    def test_delete_is_soft_and_blocks_further_changes(self):
        store_id = self.create()["store_id"]
        request = DeleteStoreRequest(store_id=store_id, modified_by=1)
        self.assertTrue(delete_store(request, self.db)["status"])
        self.assertTrue(self.db.get(TStores, store_id).is_deleted)
        self.assertFalse(delete_store(request, self.db)["status"])
        self.assertFalse(
            update_store(UpdateStoreRequest(store_id=store_id, **payload()), self.db)["status"]
        )


if __name__ == "__main__":
    unittest.main()
