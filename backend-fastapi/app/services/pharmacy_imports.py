from io import BytesIO
from zipfile import ZipFile
from decimal import Decimal

from fastapi import HTTPException
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from pydantic import ValidationError
from sqlalchemy import func, select

from app.databasemodels.pharmacy_categories import PharmacyCategory
from app.models.pharmacy import MedicineForm
from app.models.pharmacy_categories import PharmacyCategoryForm
from app.services import pharmacy as rx
from app.services.pharmacy import branch

CATEGORY_HEADERS = ["Category Name", "Description"]
MEDICINE_HEADERS = [
    "Product Name", "Category", "Generic Name", "Manufacturer", "Composition",
    "Strength", "Dosage Form", "HSN", "Storage", "Prescription",
    "Units per Strip", "Strips per Box", "Alert Days", "Minimum Stock",
    "Reorder Level", "Unit", "Selling Price", "MRP", "GST %", "Available Online",
]


def _text(value):
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def _boolean(value, default):
    if value is None or not _text(value):
        return default
    if isinstance(value, bool):
        return value
    val = _text(value).lower()
    if val in {"true", "yes", "y", "1", "enabled"}:
        return True
    if val in {"false", "no", "n", "0", "disabled"}:
        return False
    raise ValueError("Use TRUE or FALSE for this value.")


def _rows(file_bytes, required):
    if not file_bytes or len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(400, "Excel files must be smaller than 10 MB.")
    try:
        with ZipFile(BytesIO(file_bytes)) as archive:
            if sum(item.file_size for item in archive.infolist()) > 50 * 1024 * 1024:
                raise HTTPException(400, "This Excel file is too large to import.")
        book = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(400, "Upload a valid .xlsx Excel workbook.") from exc
    try:
        sheet = book.active
        if (sheet.max_row or 0) > 2001 or (sheet.max_column or 0) > 40:
            raise HTTPException(400, "Excel imports are limited to 2,000 rows and 40 columns.")
        values = sheet.iter_rows(values_only=True)
        header = next(values, None)
        if not header:
            raise HTTPException(400, "The Excel sheet is empty.")
        headers = [" ".join(_text(value).lower().replace("_", " ").split()) for value in header]
        missing = required - set(headers)
        if missing:
            raise HTTPException(400, "Missing required Excel columns: " + ", ".join(sorted(missing)))
        rows = []
        for number, cells in enumerate(values, start=2):
            if not any(cell is not None and _text(cell) for cell in cells):
                continue
            rows.append((number, {key: cells[i] if i < len(cells) else None
                                  for i, key in enumerate(headers) if key}))
        if not rows:
            raise HTTPException(400, "The Excel sheet has no rows to import.")
        return rows
    finally:
        book.close()


def import_categories(db, store, user, data):
    rows = _rows(data, {"category name"})
    imported, errors = 0, []
    for number, row in rows:
        try:
            with db.begin_nested():
                form = PharmacyCategoryForm(name=_text(row.get("category name")))
                result = rx.create_pharmacy_category(db, store, user, form)
                imported += 1
        except (HTTPException, ValidationError, ValueError) as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            errors.append({"row": number, "detail": detail})
    return {"imported": imported, "total_rows": len(rows), "errors": errors}


def import_medicines(db, store, user, data):
    rows = _rows(data, {"product name", "category", "generic name", "selling price", "mrp"})
    categories = {category.name.strip().lower(): category.id
                  for category in db.scalars(branch(PharmacyCategory, store.store_id))}
    imported, errors = 0, []
    for number, row in rows:
        try:
            with db.begin_nested():
                category_name = _text(row.get("category"))
                category_id = categories.get(category_name.lower())
                if category_id is None:
                    raise ValueError(f"Pharmacy category '{category_name}' was not found. Create or import categories first.")
                form = MedicineForm(
                    product_name=_text(row.get("product name")),
                    category_id=category_id,
                    generic_name=_text(row.get("generic name")),
                    manufacturer=_text(row.get("manufacturer")),
                    composition=_text(row.get("composition")),
                    strength=_text(row.get("strength")),
                    dosage_form=_text(row.get("dosage form")),
                    hsn=_text(row.get("hsn")),
                    storage=_text(row.get("storage")),
                    prescription=_boolean(row.get("prescription"), False),
                    units_per_strip=row.get("units per strip") or 1,
                    strips_per_box=row.get("strips per box") or 1,
                    alert_days=row.get("alert days") or 90,
                    minimum_stock=row.get("minimum stock") or 0,
                    reorder_level=row.get("reorder level") or 0,
                    unit=_text(row.get("unit")) or "Unit",
                    selling_price=Decimal(str(row.get("selling price"))),
                    mrp=Decimal(str(row.get("mrp"))),
                    gst_percentage=Decimal(str(row.get("gst %") or 0)),
                    barcode=_text(row.get("barcode")),
                    available_online=_boolean(row.get("available online"), True),
                )
                rx.create_medicine(db, store, user, form)
                imported += 1
        except (HTTPException, ValidationError, ValueError, TypeError) as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            errors.append({"row": number, "detail": detail})
    return {"imported": imported, "total_rows": len(rows), "errors": errors}


def template(kind):
    headers = MEDICINE_HEADERS if kind == "medicines" else CATEGORY_HEADERS
    book = Workbook()
    sheet = book.active
    sheet.title = "Pharmacy " + kind.title()
    sheet.append(headers)
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = sheet.dimensions
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="2C61D9")
    for column in sheet.columns:
        sheet.column_dimensions[column[0].column_letter].width = min(32, max(16, len(str(column[0].value or "")) + 3))
    output = BytesIO()
    book.save(output)
    book.close()
    return output.getvalue()
