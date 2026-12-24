import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from sqlalchemy import create_engine, text

from app.db_models import TMasterTypes, TMasters
from app.services.category_service import (
    _is_active_gst_percentage,
    _is_active_category_type,
    _is_active_unit,
    create_category_service,
    get_category_types_service,
    get_gst_rates,
    get_units_service,
)
from app.models.category.category_models import CategoryCreateRequest
from app.services.master_service import (
    migrate_category_types_to_masters,
    migrate_gst_rates_to_masters,
    migrate_units_to_masters,
)


class FakeQuery:
    def __init__(self, result):
        self.result = result

    def filter(self, *conditions):
        return self

    def order_by(self, *columns):
        return self

    def first(self):
        return self.result

    def all(self):
        return self.result


class FakeDatabase:
    def __init__(self, master_type, category_types):
        self.master_type = master_type
        self.category_types = category_types

    def query(self, model):
        if model is TMasterTypes:
            return FakeQuery(self.master_type)
        if model is TMasters:
            return FakeQuery(self.category_types)
        raise AssertionError(f"Unexpected model: {model}")


class CategoryTypeTests(unittest.TestCase):
    def test_category_type_options_are_read_from_master_data(self):
        db = FakeDatabase(
            SimpleNamespace(master_type_id=7),
            [
                SimpleNamespace(master_id=3, master_name="Grocery"),
                SimpleNamespace(master_id=4, master_name="Electronics"),
            ],
        )

        response = get_category_types_service(db)

        self.assertTrue(response["status"])
        self.assertEqual(
            response["data"],
            [
                {"category_type_id": 3, "type_name": "Grocery"},
                {"category_type_id": 4, "type_name": "Electronics"},
            ],
        )

    def test_category_type_validation_matches_the_master_item(self):
        db = FakeDatabase(
            SimpleNamespace(master_type_id=7),
            [SimpleNamespace(master_name="Home & Kitchen")],
        )

        self.assertTrue(_is_active_category_type("home_&_kitchen", db))
        self.assertFalse(_is_active_category_type("Unlisted", db))

    def test_gst_rate_options_and_validation_use_master_data(self):
        db = FakeDatabase(
            SimpleNamespace(master_type_id=8),
            [
                SimpleNamespace(master_id=6, master_name="18%"),
                SimpleNamespace(master_id=7, master_name="5%"),
                SimpleNamespace(master_id=5, master_name="0% (Exempt)"),
            ],
        )

        response = get_gst_rates(db)

        self.assertTrue(response["status"])
        self.assertEqual(
            response["data"],
            [
                {"gst_rate_id": 5, "gst_label": "0% (Exempt)", "gst_percentage": 0.0},
                {"gst_rate_id": 7, "gst_label": "5%", "gst_percentage": 5.0},
                {"gst_rate_id": 6, "gst_label": "18%", "gst_percentage": 18.0},
            ],
        )
        self.assertTrue(_is_active_gst_percentage(18, db))
        self.assertFalse(_is_active_gst_percentage(12, db))

    def test_units_are_read_and_validated_from_master_data(self):
        db = FakeDatabase(
            SimpleNamespace(master_type_id=9),
            [
                SimpleNamespace(master_id=8, master_name="Pieces"),
                SimpleNamespace(master_id=9, master_name="Kilogram"),
            ],
        )

        response = get_units_service(db)

        self.assertTrue(response["status"])
        self.assertEqual(
            response["data"],
            [
                {"unit_id": 8, "unit_name": "Pieces"},
                {"unit_id": 9, "unit_name": "Kilogram"},
            ],
        )
        self.assertTrue(_is_active_unit("pieces", db))
        self.assertFalse(_is_active_unit("carton", db))

    @patch("app.services.category_service._is_active_category_type", return_value=False)
    def test_category_creation_rejects_types_not_in_master_data(self, _validate_type):
        db = MagicMock()
        request = CategoryCreateRequest(
            category_name="New category",
            category_type="unlisted",
        )

        response = create_category_service(request, db)

        self.assertFalse(response["status"])
        self.assertIn("Master Data", response["message"])
        db.query.assert_not_called()

    @patch(
        "app.services.category_service._is_active_gst_percentage",
        return_value=False,
    )
    @patch(
        "app.services.category_service._is_active_category_type",
        return_value=True,
    )
    def test_category_creation_rejects_gst_rates_not_in_master_data(
        self,
        _validate_category_type,
        _validate_gst_rate,
    ):
        db = MagicMock()
        request = CategoryCreateRequest(
            category_name="New category",
            category_type="grocery",
            gst_percentage=22,
        )

        response = create_category_service(request, db)

        self.assertFalse(response["status"])
        self.assertIn("GST Percentage", response["message"])
        db.query.assert_not_called()

    @patch("app.services.category_service._is_active_unit", return_value=False)
    @patch(
        "app.services.category_service._is_active_gst_percentage",
        return_value=True,
    )
    @patch(
        "app.services.category_service._is_active_category_type",
        return_value=True,
    )
    def test_category_creation_rejects_units_not_in_master_data(
        self,
        _validate_category_type,
        _validate_gst_rate,
        _validate_unit,
    ):
        db = MagicMock()
        request = CategoryCreateRequest(
            category_name="New category",
            category_type="grocery",
            default_unit="carton",
        )

        response = create_category_service(request, db)

        self.assertFalse(response["status"])
        self.assertIn("Unit", response["message"])
        db.query.assert_not_called()

    def test_legacy_category_types_migrate_idempotently(self):
        engine = create_engine("sqlite://")
        with engine.begin() as connection:
            connection.execute(
                text(
                    """
                    CREATE TABLE t_mastertypes (
                        master_type_id INTEGER PRIMARY KEY,
                        master_type_name TEXT UNIQUE NOT NULL,
                        master_type_description TEXT,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_masters (
                        master_id INTEGER PRIMARY KEY,
                        master_type_id INTEGER NOT NULL,
                        master_name TEXT NOT NULL,
                        master_code TEXT NOT NULL,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL,
                        UNIQUE (master_type_id, master_name),
                        UNIQUE (master_type_id, master_code)
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_category_types (
                        category_type_id INTEGER PRIMARY KEY,
                        type_name TEXT,
                        is_deleted BOOLEAN
                    )
                    """
                )
            )
            connection.execute(
                text("CREATE TABLE t_category (category_type TEXT)")
            )
            connection.execute(
                text(
                    """
                    INSERT INTO t_category_types
                        (category_type_id, type_name, is_deleted)
                    VALUES (1, 'Grocery', false)
                    """
                )
            )
            connection.execute(
                text("INSERT INTO t_category (category_type) VALUES ('specialty')")
            )

            migrate_category_types_to_masters(connection)
            migrate_category_types_to_masters(connection)

            master_types = connection.execute(
                text(
                    "SELECT master_type_id FROM t_mastertypes "
                    "WHERE master_type_name = 'Category Type'"
                )
            ).all()
            master_items = connection.execute(
                text(
                    "SELECT master_name FROM t_masters "
                    "ORDER BY master_name"
                )
            ).scalars().all()

        engine.dispose()
        self.assertEqual(len(master_types), 1)
        self.assertEqual(master_items, ["Grocery", "Specialty"])

    def test_legacy_gst_rates_migrate_idempotently(self):
        engine = create_engine("sqlite://")
        with engine.begin() as connection:
            connection.execute(
                text(
                    """
                    CREATE TABLE t_mastertypes (
                        master_type_id INTEGER PRIMARY KEY,
                        master_type_name TEXT UNIQUE NOT NULL,
                        master_type_description TEXT,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_masters (
                        master_id INTEGER PRIMARY KEY,
                        master_type_id INTEGER NOT NULL,
                        master_name TEXT NOT NULL,
                        master_code TEXT NOT NULL,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL,
                        UNIQUE (master_type_id, master_name),
                        UNIQUE (master_type_id, master_code)
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_gst_rates (
                        gst_rate_id INTEGER PRIMARY KEY,
                        gst_percentage NUMERIC NOT NULL,
                        gst_label TEXT,
                        is_deleted BOOLEAN
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_category (
                        gst_percentage NUMERIC
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    INSERT INTO t_gst_rates
                        (gst_rate_id, gst_percentage, gst_label, is_deleted)
                    VALUES (1, 5, '5%', false)
                    """
                )
            )
            connection.execute(
                text("INSERT INTO t_category (gst_percentage) VALUES (18)")
            )

            migrate_gst_rates_to_masters(connection)
            migrate_gst_rates_to_masters(connection)

            master_types = connection.execute(
                text(
                    "SELECT master_type_id FROM t_mastertypes "
                    "WHERE master_type_name = 'GST Percentage'"
                )
            ).all()
            master_items = connection.execute(
                text("SELECT master_name FROM t_masters ORDER BY master_name")
            ).scalars().all()

        engine.dispose()
        self.assertEqual(len(master_types), 1)
        self.assertEqual(master_items, ["18%", "5%"])

    def test_legacy_units_migrate_idempotently(self):
        engine = create_engine("sqlite://")
        with engine.begin() as connection:
            connection.execute(
                text(
                    """
                    CREATE TABLE t_mastertypes (
                        master_type_id INTEGER PRIMARY KEY,
                        master_type_name TEXT UNIQUE NOT NULL,
                        master_type_description TEXT,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_masters (
                        master_id INTEGER PRIMARY KEY,
                        master_type_id INTEGER NOT NULL,
                        master_name TEXT NOT NULL,
                        master_code TEXT NOT NULL,
                        is_active BOOLEAN NOT NULL,
                        is_deleted BOOLEAN NOT NULL,
                        UNIQUE (master_type_id, master_name),
                        UNIQUE (master_type_id, master_code)
                    )
                    """
                )
            )
            connection.execute(
                text(
                    """
                    CREATE TABLE t_units (
                        unit_id INTEGER PRIMARY KEY,
                        unit_name TEXT,
                        is_active BOOLEAN
                    )
                    """
                )
            )
            connection.execute(
                text("CREATE TABLE t_category (default_unit TEXT)")
            )
            connection.execute(
                text(
                    """
                    INSERT INTO t_units (unit_id, unit_name, is_active)
                    VALUES (1, 'Kilogram', true)
                    """
                )
            )
            connection.execute(
                text("INSERT INTO t_category (default_unit) VALUES ('pieces')")
            )

            migrate_units_to_masters(connection)
            migrate_units_to_masters(connection)

            master_types = connection.execute(
                text(
                    "SELECT master_type_id FROM t_mastertypes "
                    "WHERE master_type_name = 'Unit'"
                )
            ).all()
            master_items = connection.execute(
                text("SELECT master_name FROM t_masters ORDER BY master_name")
            ).scalars().all()

        engine.dispose()
        self.assertEqual(len(master_types), 1)
        self.assertEqual(master_items, ["Kilogram", "Pieces"])


if __name__ == "__main__":
    unittest.main()
