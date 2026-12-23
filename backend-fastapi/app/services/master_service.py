import re
from decimal import Decimal

from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.databasemodels.manufacturer import TManufacturers
from app.db_models import TMasters, TMasterTypes
from app.models.master_models import (
    MasterCreate,
    MasterTypeCreate,
    MasterTypeUpdate,
    MasterUpdate,
)


PROTECTED_MASTER_TYPE_NAMES = {
    "manufacturer type",
    "category type",
    "gst percentage",
    "unit",
    "country",
    "state",
    "tax registration type",
    "industry type",
    "capacity unit",
}


def _normalize_category_type(value: str) -> str:
    return "_".join(value.strip().lower().split())


def migrate_category_types_to_masters(connection):
    legacy_types = connection.execute(
        text(
            """
            SELECT category_type_id, type_name, is_deleted
            FROM t_category_types
            WHERE type_name IS NOT NULL AND trim(type_name) <> ''
            ORDER BY category_type_id
            """
        )
    ).mappings().all()
    legacy_category_values = connection.execute(
        text(
            """
            SELECT DISTINCT category_type
            FROM t_category
            WHERE category_type IS NOT NULL AND trim(category_type) <> ''
            """
        )
    ).scalars().all()

    master_type = connection.execute(
        text(
            """
            SELECT master_type_id, is_deleted
            FROM t_mastertypes
            WHERE lower(trim(master_type_name)) = lower(:name)
            """
        ),
        {"name": "Category Type"},
    ).mappings().first()

    if master_type is None:
        master_type_id = connection.execute(
            text(
                """
                INSERT INTO t_mastertypes (
                    master_type_name, master_type_description, is_active, is_deleted
                )
                VALUES (:name, :description, true, false)
                RETURNING master_type_id
                """
            ),
            {
                "name": "Category Type",
                "description": "Category type options used by category records.",
            },
        ).scalar_one()
    else:
        master_type_id = master_type["master_type_id"]
        if master_type["is_deleted"]:
            connection.execute(
                text(
                    """
                    UPDATE t_mastertypes
                    SET is_deleted = false, is_active = true
                    WHERE master_type_id = :id
                    """
                ),
                {"id": master_type_id},
            )

    options = {}
    for legacy_type in legacy_types:
        name = legacy_type["type_name"].strip()
        normalized_name = _normalize_category_type(name)
        if normalized_name:
            options.setdefault(
                normalized_name,
                {
                    "name": name,
                    "code": None,
                    "is_deleted": bool(legacy_type["is_deleted"]),
                },
            )

    for category_value in legacy_category_values:
        normalized_name = _normalize_category_type(category_value)
        if normalized_name:
            display_name = " ".join(
                part.capitalize()
                for part in category_value.replace("_", " ").split()
            )
            options.setdefault(
                normalized_name,
                {
                    "name": display_name,
                    "code": None,
                    "is_deleted": False,
                },
            )

    for option in options.values():
        existing_item = connection.execute(
            text(
                """
                SELECT master_id
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND lower(trim(master_name)) = lower(:name)
                """
            ),
            {"type_id": master_type_id, "name": option["name"]},
        ).first()
        if existing_item is not None:
            continue

        base_code = (
            (option["code"] or _normalize_category_type(option["name"]))
            .strip()
            .upper()[:50]
        ) or "CATEGORY"
        master_code = base_code
        suffix = 1
        while connection.execute(
            text(
                """
                SELECT 1
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND upper(master_code) = upper(:code)
                """
            ),
            {"type_id": master_type_id, "code": master_code},
        ).first():
            suffix_text = f"-{suffix}"
            master_code = f"{base_code[:50 - len(suffix_text)]}{suffix_text}"
            suffix += 1

        connection.execute(
            text(
                """
                INSERT INTO t_masters (
                    master_type_id, master_name, master_code,
                    is_active, is_deleted
                )
                VALUES (:type_id, :name, :code, :active, :deleted)
                """
            ),
            {
                "type_id": master_type_id,
                "name": option["name"],
                "code": master_code,
                "active": not option["is_deleted"],
                "deleted": option["is_deleted"],
            },
        )


def _format_gst_percentage(value):
    return format(Decimal(str(value)).normalize(), "f")


def _parse_gst_percentage(value):
    match = re.search(r"\d+(?:\.\d+)?", str(value))
    return Decimal(match.group()) if match else None


def migrate_gst_rates_to_masters(connection):
    legacy_rates = connection.execute(
        text(
            """
            SELECT gst_rate_id, gst_percentage, gst_label, is_deleted
            FROM t_gst_rates
            ORDER BY gst_rate_id
            """
        )
    ).mappings().all()
    category_rates = connection.execute(
        text(
            """
            SELECT DISTINCT gst_percentage
            FROM t_category
            WHERE gst_percentage IS NOT NULL
            """
        )
    ).scalars().all()

    master_type = connection.execute(
        text(
            """
            SELECT master_type_id, is_deleted
            FROM t_mastertypes
            WHERE lower(trim(master_type_name)) = lower(:name)
            """
        ),
        {"name": "GST Percentage"},
    ).mappings().first()

    if master_type is None:
        master_type_id = connection.execute(
            text(
                """
                INSERT INTO t_mastertypes (
                    master_type_name, master_type_description, is_active, is_deleted
                )
                VALUES (:name, :description, true, false)
                RETURNING master_type_id
                """
            ),
            {
                "name": "GST Percentage",
                "description": "GST percentage options used by category records.",
            },
        ).scalar_one()
    else:
        master_type_id = master_type["master_type_id"]
        if master_type["is_deleted"]:
            connection.execute(
                text(
                    """
                    UPDATE t_mastertypes
                    SET is_deleted = false, is_active = true
                    WHERE master_type_id = :id
                    """
                ),
                {"id": master_type_id},
            )

    options = {}
    for legacy_rate in legacy_rates:
        rate = _format_gst_percentage(legacy_rate["gst_percentage"])
        label = (legacy_rate["gst_label"] or "").strip()
        if _parse_gst_percentage(label) != Decimal(rate):
            label = f"{rate}% ({label})" if label else f"{rate}%"
        options.setdefault(
            rate,
            {
                "name": label,
                "is_deleted": bool(legacy_rate["is_deleted"]),
            },
        )

    for category_rate in category_rates:
        rate = _format_gst_percentage(category_rate)
        options.setdefault(
            rate,
            {"name": f"{rate}%", "is_deleted": False},
        )

    existing_items = connection.execute(
        text(
            """
            SELECT master_name
            FROM t_masters
            WHERE master_type_id = :type_id
            """
        ),
        {"type_id": master_type_id},
    ).scalars().all()
    existing_rates = {
        _format_gst_percentage(rate)
        for name in existing_items
        if (rate := _parse_gst_percentage(name)) is not None
    }

    for rate, option in options.items():
        if rate in existing_rates:
            continue

        base_code = f"GST-{rate}".replace(".", "_")[:50]
        master_code = base_code
        suffix = 1
        while connection.execute(
            text(
                """
                SELECT 1
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND upper(master_code) = upper(:code)
                """
            ),
            {"type_id": master_type_id, "code": master_code},
        ).first():
            suffix_text = f"-{suffix}"
            master_code = f"{base_code[:50 - len(suffix_text)]}{suffix_text}"
            suffix += 1

        connection.execute(
            text(
                """
                INSERT INTO t_masters (
                    master_type_id, master_name, master_code,
                    is_active, is_deleted
                )
                VALUES (:type_id, :name, :code, :active, :deleted)
                """
            ),
            {
                "type_id": master_type_id,
                "name": option["name"],
                "code": master_code,
                "active": not option["is_deleted"],
                "deleted": option["is_deleted"],
            },
        )
        existing_rates.add(rate)


def _normalize_unit_name(value):
    return " ".join(value.strip().lower().split())


def migrate_units_to_masters(connection):
    legacy_units = connection.execute(
        text(
            """
            SELECT unit_id, unit_name, is_active
            FROM t_units
            WHERE unit_name IS NOT NULL AND trim(unit_name) <> ''
            ORDER BY unit_id
            """
        )
    ).mappings().all()
    category_units = connection.execute(
        text(
            """
            SELECT DISTINCT default_unit
            FROM t_category
            WHERE default_unit IS NOT NULL AND trim(default_unit) <> ''
            """
        )
    ).scalars().all()

    master_type = connection.execute(
        text(
            """
            SELECT master_type_id, is_deleted
            FROM t_mastertypes
            WHERE lower(trim(master_type_name)) = lower(:name)
            """
        ),
        {"name": "Unit"},
    ).mappings().first()

    if master_type is None:
        master_type_id = connection.execute(
            text(
                """
                INSERT INTO t_mastertypes (
                    master_type_name, master_type_description, is_active, is_deleted
                )
                VALUES (:name, :description, true, false)
                RETURNING master_type_id
                """
            ),
            {
                "name": "Unit",
                "description": "Units used by category inventory settings.",
            },
        ).scalar_one()
    else:
        master_type_id = master_type["master_type_id"]
        if master_type["is_deleted"]:
            connection.execute(
                text(
                    """
                    UPDATE t_mastertypes
                    SET is_deleted = false, is_active = true
                    WHERE master_type_id = :id
                    """
                ),
                {"id": master_type_id},
            )

    options = {}
    for legacy_unit in legacy_units:
        name = legacy_unit["unit_name"].strip()
        normalized_name = _normalize_unit_name(name)
        if normalized_name:
            options.setdefault(
                normalized_name,
                {
                    "name": name,
                    "is_active": bool(legacy_unit["is_active"]),
                },
            )

    for category_unit in category_units:
        normalized_name = _normalize_unit_name(category_unit)
        if normalized_name:
            display_name = " ".join(
                word.capitalize() for word in category_unit.strip().split()
            )
            options.setdefault(
                normalized_name,
                {"name": display_name, "is_active": True},
            )

    existing_names = {
        _normalize_unit_name(name)
        for name in connection.execute(
            text(
                """
                SELECT master_name
                FROM t_masters
                WHERE master_type_id = :type_id
                """
            ),
            {"type_id": master_type_id},
        ).scalars().all()
    }

    for normalized_name, option in options.items():
        if normalized_name in existing_names:
            continue

        base_code = f"UNIT-{normalized_name.upper()}"[:50]
        master_code = base_code
        suffix = 1
        while connection.execute(
            text(
                """
                SELECT 1
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND upper(master_code) = upper(:code)
                """
            ),
            {"type_id": master_type_id, "code": master_code},
        ).first():
            suffix_text = f"-{suffix}"
            master_code = f"{base_code[:50 - len(suffix_text)]}{suffix_text}"
            suffix += 1

        connection.execute(
            text(
                """
                INSERT INTO t_masters (
                    master_type_id, master_name, master_code,
                    is_active, is_deleted
                )
                VALUES (:type_id, :name, :code, :active, false)
                """
            ),
            {
                "type_id": master_type_id,
                "name": option["name"],
                "code": master_code,
                "active": option["is_active"],
            },
        )
        existing_names.add(normalized_name)


def migrate_manufacturer_types_to_masters(connection):
    connection.execute(
        text("ALTER TABLE t_masters ADD COLUMN IF NOT EXISTS parent_master_id INTEGER")
    )

    legacy_types = connection.execute(
        text(
            """
            SELECT manufacturer_type_id, manufacturer_type_code,
                   manufacturer_type_name, manufacturer_type_description,
                   is_active, is_deleted
            FROM t_manufacturer_types
            """
        )
    ).mappings().all()

    master_type = connection.execute(
        text(
            """
            SELECT master_type_id, is_deleted
            FROM t_mastertypes
            WHERE lower(master_type_name) = lower(:name)
            """
        ),
        {"name": "Manufacturer Type"},
    ).mappings().first()

    if master_type is None:
        manufacturer_master_type_id = connection.execute(
            text(
                """
                INSERT INTO t_mastertypes (
                    master_type_name, master_type_description, is_active, is_deleted
                )
                VALUES (:name, :description, true, false)
                RETURNING master_type_id
                """
            ),
            {
                "name": "Manufacturer Type",
                "description": "Manufacturer categories used in manufacturer records.",
            },
        ).scalar_one()
    else:
        manufacturer_master_type_id = master_type["master_type_id"]
        if master_type["is_deleted"]:
            connection.execute(
                text(
                    """
                    UPDATE t_mastertypes
                    SET is_deleted = false, is_active = true
                    WHERE master_type_id = :id
                    """
                ),
                {"id": manufacturer_master_type_id},
            )

    foreign_keys = inspect(connection).get_foreign_keys("t_manufacturers")
    for foreign_key in foreign_keys:
        if (
            "manufacturer_type_id" in foreign_key["constrained_columns"]
            and foreign_key["referred_table"] != "t_masters"
        ):
            constraint_name = connection.dialect.identifier_preparer.quote(
                foreign_key["name"]
            )
            connection.execute(
                text(
                    f"ALTER TABLE t_manufacturers DROP CONSTRAINT {constraint_name}"
                )
            )

    for legacy_type in legacy_types:
        master_code = legacy_type["manufacturer_type_code"].strip().upper()
        master_name = legacy_type["manufacturer_type_name"].strip()
        master_item = connection.execute(
            text(
                """
                SELECT master_id
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND upper(master_code) = upper(:code)
                """
            ),
            {"type_id": manufacturer_master_type_id, "code": master_code},
        ).first()
        if master_item is None:
            master_item = connection.execute(
                text(
                    """
                    SELECT master_id
                    FROM t_masters
                    WHERE master_type_id = :type_id
                      AND lower(master_name) = lower(:name)
                    """
                ),
                {"type_id": manufacturer_master_type_id, "name": master_name},
            ).first()

        if master_item is None:
            master_id = connection.execute(
                text(
                    """
                    INSERT INTO t_masters (
                        master_type_id, master_name, master_code,
                        master_description, is_active, is_deleted
                    )
                    VALUES (
                        :type_id, :name, :code, :description, :active, :deleted
                    )
                    RETURNING master_id
                    """
                ),
                {
                    "type_id": manufacturer_master_type_id,
                    "name": master_name,
                    "code": master_code,
                    "description": legacy_type["manufacturer_type_description"],
                    "active": legacy_type["is_active"],
                    "deleted": legacy_type["is_deleted"],
                },
            ).scalar_one()
        else:
            master_id = master_item[0]

        connection.execute(
            text(
                """
                UPDATE t_manufacturers
                SET manufacturer_type_id = :master_id
                WHERE manufacturer_type_id = :legacy_id
                """
            ),
            {"master_id": master_id, "legacy_id": legacy_type["manufacturer_type_id"]},
        )

    manufacturer_type_foreign_key_exists = any(
        "manufacturer_type_id" in foreign_key["constrained_columns"]
        and foreign_key["referred_table"] == "t_masters"
        and foreign_key["referred_columns"] == ["master_id"]
        for foreign_key in inspect(connection).get_foreign_keys("t_manufacturers")
    )
    if not manufacturer_type_foreign_key_exists:
        connection.execute(
            text(
                """
                ALTER TABLE t_manufacturers
                ADD CONSTRAINT fk_t_manufacturers_master_type
                FOREIGN KEY (manufacturer_type_id) REFERENCES t_masters(master_id)
                """
            )
        )

    def ensure_master_type(name: str, description: str) -> int:
        existing_type = connection.execute(
            text(
                """
                SELECT master_type_id
                FROM t_mastertypes
                WHERE lower(master_type_name) = lower(:name)
                """
            ),
            {"name": name},
        ).first()
        if existing_type:
            return existing_type[0]
        return connection.execute(
            text(
                """
                INSERT INTO t_mastertypes (
                    master_type_name, master_type_description, is_active, is_deleted
                )
                VALUES (:name, :description, true, false)
                RETURNING master_type_id
                """
            ),
            {"name": name, "description": description},
        ).scalar_one()

    country_type_id = ensure_master_type("Country", "Countries used in address dropdowns.")
    state_type_id = ensure_master_type("State", "States linked to a country.")

    legacy_countries = connection.execute(
        text(
            """
            SELECT country_id, country_name, is_deleted
            FROM t_countries
            ORDER BY country_id
            """
        )
    ).mappings().all()
    country_master_ids: dict[int, int] = {}
    for country in legacy_countries:
        master_item = connection.execute(
            text(
                """
                SELECT master_id
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND lower(master_name) = lower(:name)
                """
            ),
            {"type_id": country_type_id, "name": country["country_name"]},
        ).first()
        if master_item is None:
            country_master_id = connection.execute(
                text(
                    """
                    INSERT INTO t_masters (
                        master_type_id, master_name, master_code, is_active, is_deleted
                    )
                    VALUES (
                        :type_id, :name, :code, :active, :deleted
                    )
                    RETURNING master_id
                    """
                ),
                {
                    "type_id": country_type_id,
                    "name": country["country_name"].strip(),
                    "code": f"COUNTRY-{country['country_id']}",
                    "active": not country["is_deleted"],
                    "deleted": country["is_deleted"],
                },
            ).scalar_one()
        else:
            country_master_id = master_item[0]
        country_master_ids[country["country_id"]] = country_master_id

    legacy_states = connection.execute(
        text(
            """
            SELECT state_id, country_id, state_name, is_deleted
            FROM t_states
            ORDER BY state_id
            """
        )
    ).mappings().all()
    state_master_ids: dict[int, int] = {}
    for state in legacy_states:
        parent_master_id = country_master_ids.get(state["country_id"])
        if parent_master_id is None:
            continue

        master_item = connection.execute(
            text(
                """
                SELECT master_id
                FROM t_masters
                WHERE master_type_id = :type_id
                  AND parent_master_id = :parent_id
                  AND lower(master_name) = lower(:name)
                """
            ),
            {
                "type_id": state_type_id,
                "parent_id": parent_master_id,
                "name": state["state_name"],
            },
        ).first()
        if master_item is None:
            master_item = connection.execute(
                text(
                    """
                    SELECT master_id
                    FROM t_masters
                    WHERE master_type_id = :type_id
                      AND parent_master_id IS NULL
                      AND lower(master_name) = lower(:name)
                    """
                ),
                {"type_id": state_type_id, "name": state["state_name"]},
            ).first()

        if master_item is None:
            state_master_id = connection.execute(
                text(
                    """
                    INSERT INTO t_masters (
                        master_type_id, parent_master_id, master_name, master_code,
                        is_active, is_deleted
                    )
                    VALUES (
                        :type_id, :parent_id, :name, :code, :active, :deleted
                    )
                    RETURNING master_id
                    """
                ),
                {
                    "type_id": state_type_id,
                    "parent_id": parent_master_id,
                    "name": state["state_name"].strip(),
                    "code": f"STATE-{state['state_id']}",
                    "active": not state["is_deleted"],
                    "deleted": state["is_deleted"],
                },
            ).scalar_one()
        else:
            state_master_id = master_item[0]
            connection.execute(
                text(
                    """
                    UPDATE t_masters
                    SET parent_master_id = :parent_id
                    WHERE master_id = :master_id
                      AND parent_master_id IS NULL
                    """
                ),
                {"parent_id": parent_master_id, "master_id": state_master_id},
            )
        state_master_ids[state["state_id"]] = state_master_id

    manufacturer_foreign_keys = inspect(connection).get_foreign_keys("t_manufacturers")
    for foreign_key in manufacturer_foreign_keys:
        location_columns = {"country_id", "state_id"}.intersection(
            foreign_key["constrained_columns"]
        )
        if location_columns and foreign_key["referred_table"] != "t_masters":
            constraint_name = connection.dialect.identifier_preparer.quote(
                foreign_key["name"]
            )
            connection.execute(
                text(
                    f"ALTER TABLE t_manufacturers DROP CONSTRAINT {constraint_name}"
                )
            )

    for old_country_id, country_master_id in country_master_ids.items():
        connection.execute(
            text(
                """
                UPDATE t_manufacturers
                SET country_id = :master_id
                WHERE country_id = :legacy_id
                """
            ),
            {"master_id": country_master_id, "legacy_id": old_country_id},
        )
    for old_state_id, state_master_id in state_master_ids.items():
        connection.execute(
            text(
                """
                UPDATE t_manufacturers
                SET state_id = :master_id
                WHERE state_id = :legacy_id
                """
            ),
            {"master_id": state_master_id, "legacy_id": old_state_id},
        )

    manufacturer_foreign_keys = inspect(connection).get_foreign_keys("t_manufacturers")
    for column, constraint_name in (
        ("country_id", "fk_t_manufacturers_master_country"),
        ("state_id", "fk_t_manufacturers_master_state"),
    ):
        has_master_foreign_key = any(
            column in foreign_key["constrained_columns"]
            and foreign_key["referred_table"] == "t_masters"
            and foreign_key["referred_columns"] == ["master_id"]
            for foreign_key in manufacturer_foreign_keys
        )
        if not has_master_foreign_key:
            connection.execute(
                text(
                    f"""
                    ALTER TABLE t_manufacturers
                    ADD CONSTRAINT {constraint_name}
                    FOREIGN KEY ({column}) REFERENCES t_masters(master_id)
                    """
                )
            )

    master_foreign_keys = inspect(connection).get_foreign_keys("t_masters")
    has_parent_foreign_key = any(
        "parent_master_id" in foreign_key["constrained_columns"]
        and foreign_key["referred_table"] == "t_masters"
        and foreign_key["referred_columns"] == ["master_id"]
        for foreign_key in master_foreign_keys
    )
    if not has_parent_foreign_key:
        connection.execute(
            text(
                """
                ALTER TABLE t_masters
                ADD CONSTRAINT fk_t_masters_parent_master
                FOREIGN KEY (parent_master_id) REFERENCES t_masters(master_id)
                """
            )
        )


def migrate_manufacturer_options_to_masters(connection):
    legacy_types = (
        (
            "Tax Registration Type",
            "Tax registration types used by manufacturers.",
            "t_tax_registration_types",
            "tax_registration_type_id",
            "tax_registration_code",
            "tax_registration_name",
            "description",
            "tax_registration_type_id",
            "fk_t_manufacturers_tax_registration_type_master",
        ),
        (
            "Industry Type",
            "Industry types used by manufacturers.",
            "t_industry_types",
            "industry_type_id",
            "industry_code",
            "industry_name",
            "description",
            "industry_type_id",
            "fk_t_manufacturers_industry_type_master",
        ),
        (
            "Capacity Unit",
            "Capacity units used by manufacturers.",
            "t_capacity_units",
            "capacity_unit_id",
            "capacity_unit_code",
            "capacity_unit_name",
            "description",
            "capacity_unit_id",
            "fk_t_manufacturers_capacity_unit_master",
        ),
    )

    foreign_keys = inspect(connection).get_foreign_keys("t_manufacturers")
    legacy_references = {
        column: any(
            column in foreign_key["constrained_columns"]
            and foreign_key["referred_table"] == table_name
            for foreign_key in foreign_keys
        )
        for (
            _type_name,
            _type_description,
            table_name,
            _legacy_id_column,
            _legacy_code_column,
            _legacy_name_column,
            _legacy_description_column,
            column,
            _constraint_name,
        ) in legacy_types
    }

    for foreign_key in foreign_keys:
        if any(
            column in foreign_key["constrained_columns"]
            and legacy_references[column]
            for column in legacy_references
        ):
            constraint_name = connection.dialect.identifier_preparer.quote(
                foreign_key["name"]
            )
            connection.execute(
                text(
                    f"ALTER TABLE t_manufacturers DROP CONSTRAINT {constraint_name}"
                )
            )

    for (
        type_name,
        type_description,
        table_name,
        legacy_id_column,
        legacy_code_column,
        legacy_name_column,
        legacy_description_column,
        manufacturer_column,
        constraint_name,
    ) in legacy_types:
        master_type = connection.execute(
            text(
                """
                SELECT master_type_id
                FROM t_mastertypes
                WHERE lower(master_type_name) = lower(:name)
                """
            ),
            {"name": type_name},
        ).first()
        if master_type is None:
            master_type_id = connection.execute(
                text(
                    """
                    INSERT INTO t_mastertypes (
                        master_type_name, master_type_description, is_active, is_deleted
                    )
                    VALUES (:name, :description, true, false)
                    RETURNING master_type_id
                    """
                ),
                {"name": type_name, "description": type_description},
            ).scalar_one()
        else:
            master_type_id = master_type[0]

        legacy_items = connection.execute(
            text(
                f"""
                SELECT {legacy_id_column} AS legacy_id,
                       {legacy_code_column} AS legacy_code,
                       {legacy_name_column} AS legacy_name,
                       {legacy_description_column} AS legacy_description,
                       is_deleted
                FROM {table_name}
                ORDER BY {legacy_id_column}
                """
            )
        ).mappings().all()

        for legacy_item in legacy_items:
            master_item = connection.execute(
                text(
                    """
                    SELECT master_id
                    FROM t_masters
                    WHERE master_type_id = :type_id
                      AND lower(master_name) = lower(:name)
                    """
                ),
                {"type_id": master_type_id, "name": legacy_item["legacy_name"]},
            ).first()
            if master_item is None:
                master_item = connection.execute(
                    text(
                        """
                        SELECT master_id
                        FROM t_masters
                        WHERE master_type_id = :type_id
                          AND upper(master_code) = upper(:code)
                        """
                    ),
                    {"type_id": master_type_id, "code": legacy_item["legacy_code"]},
                ).first()

            if master_item is None:
                master_id = connection.execute(
                    text(
                        """
                        INSERT INTO t_masters (
                            master_type_id, master_name, master_code,
                            master_description, is_active, is_deleted
                        )
                        VALUES (
                            :type_id, :name, :code, :description,
                            :is_active, :is_deleted
                        )
                        RETURNING master_id
                        """
                    ),
                    {
                        "type_id": master_type_id,
                        "name": legacy_item["legacy_name"].strip(),
                        "code": legacy_item["legacy_code"].strip().upper(),
                        "description": legacy_item["legacy_description"],
                        "is_active": not legacy_item["is_deleted"],
                        "is_deleted": legacy_item["is_deleted"],
                    },
                ).scalar_one()
            else:
                master_id = master_item[0]

            if legacy_references[manufacturer_column]:
                connection.execute(
                    text(
                        f"""
                        UPDATE t_manufacturers
                        SET {manufacturer_column} = :master_id
                        WHERE {manufacturer_column} = :legacy_id
                        """
                    ),
                    {"master_id": master_id, "legacy_id": legacy_item["legacy_id"]},
                )

        current_foreign_keys = inspect(connection).get_foreign_keys("t_manufacturers")
        has_master_foreign_key = any(
            manufacturer_column in foreign_key["constrained_columns"]
            and foreign_key["referred_table"] == "t_masters"
            and foreign_key["referred_columns"] == ["master_id"]
            for foreign_key in current_foreign_keys
        )
        if not has_master_foreign_key:
            connection.execute(
                text(
                    f"""
                    ALTER TABLE t_manufacturers
                    ADD CONSTRAINT {constraint_name}
                    FOREIGN KEY ({manufacturer_column}) REFERENCES t_masters(master_id)
                    """
                )
            )


def get_master_types(db: Session):
    master_types = (
        db.query(TMasterTypes)
        .filter(TMasterTypes.is_deleted.is_(False))
        .order_by(TMasterTypes.master_type_name.asc())
        .all()
    )
    return {
        "status": True,
        "data": [
            {
                "master_type_id": master_type.master_type_id,
                "master_type_name": master_type.master_type_name,
                "master_type_description": master_type.master_type_description,
                "is_active": master_type.is_active,
            }
            for master_type in master_types
        ],
    }


def create_master_type(request: MasterTypeCreate, db: Session):
    master_type_name = request.master_type_name.strip()
    if not master_type_name:
        return {"status": False, "message": "Master type name is required."}

    master_type = TMasterTypes(
        master_type_name=master_type_name,
        master_type_description=request.master_type_description.strip()
        if request.master_type_description
        else None,
    )
    db.add(master_type)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {"status": False, "message": "This master type already exists."}

    db.refresh(master_type)
    return {
        "status": True,
        "message": "Master type created successfully.",
        "data": {
            "master_type_id": master_type.master_type_id,
            "master_type_name": master_type.master_type_name,
            "master_type_description": master_type.master_type_description,
            "is_active": master_type.is_active,
        },
    }


def update_master_type(master_type_id: int, request: MasterTypeUpdate, db: Session):
    master_type = (
        db.query(TMasterTypes)
        .filter(
            TMasterTypes.master_type_id == master_type_id,
            TMasterTypes.is_deleted.is_(False),
        )
        .first()
    )
    if master_type is None:
        return {"status": False, "message": "Master type not found."}

    master_type_name = request.master_type_name.strip()
    if not master_type_name:
        return {"status": False, "message": "Master type name is required."}
    if (
        master_type.master_type_name.strip().lower() in PROTECTED_MASTER_TYPE_NAMES
        and master_type_name.lower() != master_type.master_type_name.strip().lower()
    ):
        return {"status": False, "message": "System master type names cannot be changed."}

    master_type.master_type_name = master_type_name
    master_type.master_type_description = (
        request.master_type_description.strip()
        if request.master_type_description
        else None
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {"status": False, "message": "This master type already exists."}

    db.refresh(master_type)
    return {
        "status": True,
        "message": "Master type updated successfully.",
        "data": {
            "master_type_id": master_type.master_type_id,
            "master_type_name": master_type.master_type_name,
            "master_type_description": master_type.master_type_description,
            "is_active": master_type.is_active,
        },
    }


def delete_master_type(master_type_id: int, db: Session):
    master_type = (
        db.query(TMasterTypes)
        .filter(
            TMasterTypes.master_type_id == master_type_id,
            TMasterTypes.is_deleted.is_(False),
        )
        .first()
    )
    if master_type is None:
        return {"status": False, "message": "Master type not found."}
    if master_type.master_type_name.strip().lower() in PROTECTED_MASTER_TYPE_NAMES:
        return {"status": False, "message": "System master types cannot be deleted."}

    has_items = (
        db.query(TMasters.master_id)
        .filter(
            TMasters.master_type_id == master_type_id,
            TMasters.is_deleted.is_(False),
        )
        .first()
        is not None
    )
    if has_items:
        return {
            "status": False,
            "message": "Delete or move this type's master values before deleting the type.",
        }

    master_type.is_deleted = True
    master_type.is_active = False
    db.commit()
    return {"status": True, "message": "Master type deleted successfully."}


def get_masters(master_type_id: int, db: Session):
    masters = (
        db.query(TMasters)
        .filter(
            TMasters.master_type_id == master_type_id,
            TMasters.is_deleted.is_(False),
        )
        .order_by(TMasters.master_name.asc())
        .all()
    )
    return {
        "status": True,
        "data": [
            {
                "master_id": master.master_id,
                "master_type_id": master.master_type_id,
                "master_name": master.master_name,
                "master_code": master.master_code,
                "master_description": master.master_description,
                "parent_master_id": master.parent_master_id,
                "is_active": master.is_active,
            }
            for master in masters
        ],
    }


def create_master(request: MasterCreate, db: Session):
    master_type = (
        db.query(TMasterTypes)
        .filter(
            TMasterTypes.master_type_id == request.master_type_id,
            TMasterTypes.is_deleted.is_(False),
            TMasterTypes.is_active.is_(True),
        )
        .first()
    )
    if master_type is None:
        return {"status": False, "message": "Select an active master type."}

    master_type_name = master_type.master_type_name.strip().lower()
    parent_master_id = request.parent_master_id
    if master_type_name == "state":
        if parent_master_id is None:
            return {"status": False, "message": "Select a country for this state."}
        parent_master = (
            db.query(TMasters)
            .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
            .filter(
                TMasters.master_id == parent_master_id,
                TMasterTypes.master_type_name.ilike("Country"),
                TMasterTypes.is_active.is_(True),
                TMasterTypes.is_deleted.is_(False),
                TMasters.is_active.is_(True),
                TMasters.is_deleted.is_(False),
            )
            .first()
        )
        if parent_master is None:
            return {"status": False, "message": "Select an active Country master item."}
    elif parent_master_id is not None:
        return {"status": False, "message": "Only State items can be linked to a parent item."}

    master_name = request.master_name.strip()
    master_code = request.master_code.strip().upper()
    if not master_name or not master_code:
        return {"status": False, "message": "Master name and code are required."}

    master = TMasters(
        master_type_id=request.master_type_id,
        parent_master_id=parent_master_id,
        master_name=master_name,
        master_code=master_code,
        master_description=request.master_description.strip()
        if request.master_description
        else None,
    )
    db.add(master)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "This master name or code already exists for the selected type.",
        }

    db.refresh(master)
    return {
        "status": True,
        "message": "Master item created successfully.",
        "data": {
            "master_id": master.master_id,
            "master_type_id": master.master_type_id,
            "master_name": master.master_name,
            "master_code": master.master_code,
            "master_description": master.master_description,
            "parent_master_id": master.parent_master_id,
            "is_active": master.is_active,
        },
    }


def _validate_master_parent(
    master_type: TMasterTypes,
    parent_master_id: int | None,
    db: Session,
):
    if master_type.master_type_name.strip().lower() == "state":
        if parent_master_id is None:
            return None, "Select a country for this state."
        parent_master = (
            db.query(TMasters)
            .join(TMasterTypes, TMasterTypes.master_type_id == TMasters.master_type_id)
            .filter(
                TMasters.master_id == parent_master_id,
                TMasterTypes.master_type_name.ilike("Country"),
                TMasterTypes.is_active.is_(True),
                TMasterTypes.is_deleted.is_(False),
                TMasters.is_active.is_(True),
                TMasters.is_deleted.is_(False),
            )
            .first()
        )
        if parent_master is None:
            return None, "Select an active Country master item."
    elif parent_master_id is not None:
        return None, "Only State items can be linked to a parent item."
    return parent_master_id, None


def update_master(master_id: int, request: MasterUpdate, db: Session):
    master = (
        db.query(TMasters)
        .filter(
            TMasters.master_id == master_id,
            TMasters.is_deleted.is_(False),
        )
        .first()
    )
    if master is None:
        return {"status": False, "message": "Master item not found."}
    if request.master_type_id != master.master_type_id:
        return {"status": False, "message": "A master item cannot be moved to another type."}

    master_type = (
        db.query(TMasterTypes)
        .filter(
            TMasterTypes.master_type_id == master.master_type_id,
            TMasterTypes.is_deleted.is_(False),
            TMasterTypes.is_active.is_(True),
        )
        .first()
    )
    if master_type is None:
        return {"status": False, "message": "Select an active master type."}

    parent_master_id, parent_error = _validate_master_parent(
        master_type,
        request.parent_master_id,
        db,
    )
    if parent_error:
        return {"status": False, "message": parent_error}

    master_name = request.master_name.strip()
    master_code = request.master_code.strip().upper()
    if not master_name or not master_code:
        return {"status": False, "message": "Master name and code are required."}

    if (
        master_type.master_type_name.strip().lower() == "state"
        and master.parent_master_id != parent_master_id
    ):
        state_is_referenced = (
            db.query(TManufacturers.manufacturer_id)
            .filter(TManufacturers.state_id == master_id)
            .first()
            is not None
        )
        if state_is_referenced:
            return {
                "status": False,
                "message": "This State is used by a manufacturer and cannot be moved to another Country.",
            }

    master.master_name = master_name
    master.master_code = master_code
    master.master_description = (
        request.master_description.strip() if request.master_description else None
    )
    master.parent_master_id = parent_master_id
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return {
            "status": False,
            "message": "This master name or code already exists for the selected type.",
        }

    db.refresh(master)
    return {
        "status": True,
        "message": "Master item updated successfully.",
        "data": {
            "master_id": master.master_id,
            "master_type_id": master.master_type_id,
            "master_name": master.master_name,
            "master_code": master.master_code,
            "master_description": master.master_description,
            "parent_master_id": master.parent_master_id,
            "is_active": master.is_active,
        },
    }


def delete_master(master_id: int, db: Session):
    master = (
        db.query(TMasters)
        .filter(
            TMasters.master_id == master_id,
            TMasters.is_deleted.is_(False),
        )
        .first()
    )
    if master is None:
        return {"status": False, "message": "Master item not found."}

    has_children = (
        db.query(TMasters.master_id)
        .filter(
            TMasters.parent_master_id == master_id,
            TMasters.is_deleted.is_(False),
        )
        .first()
        is not None
    )
    if has_children:
        return {
            "status": False,
            "message": "This item has linked State values and cannot be deleted.",
        }

    is_used = (
        db.query(TManufacturers.manufacturer_id)
        .filter(
            (TManufacturers.manufacturer_type_id == master_id)
            | (TManufacturers.tax_registration_type_id == master_id)
            | (TManufacturers.industry_type_id == master_id)
            | (TManufacturers.capacity_unit_id == master_id)
            | (TManufacturers.country_id == master_id)
            | (TManufacturers.state_id == master_id)
        )
        .first()
        is not None
    )
    if is_used:
        return {
            "status": False,
            "message": "This master value is used by a manufacturer and cannot be deleted.",
        }

    master.is_deleted = True
    master.is_active = False
    db.commit()
    return {"status": True, "message": "Master item deleted successfully."}
