# Pharmacy phase 2 review

Implemented locally for review. Phase 3 has not started.

## Impact

Pharmacy owners and authorized administrators can maintain medicines, register branch suppliers, place purchase orders, receive supplier invoices and manage batches. The existing category editor and store-local product, pricing and inventory records are reused. Retail keeps its current routes, POS and catalog. Existing products are not automatically converted to medicines. Use **Medicine master** for batch-managed items. The general catalog is for other goods.

## Files and database

- DataBase-Tables/migrations/pharmacy_phase_2.sql adds five tables in smartstock and an append-only movement trigger. Apply this migration before deploying the API, even if application startup already created the tables. No existing inventory or customer data is migrated. The local database has already been migrated.
- backend-fastapi/app/databasemodels/pharmacy.py defines t_pharmacy_medicines, t_pharmacy_suppliers, t_pharmacy_purchases, t_pharmacy_batches and t_pharmacy_movements. Each table includes the branch store ID. Supplier records are local purchasing contacts and do not grant ERP login access.
- backend-fastapi/app/models/pharmacy.py validates incoming forms. app/main.py registers app/routes/pharmacy.py. app/services/pharmacy.py handles inventory and procurement. app/services/store_orders_service.py connects the existing store catalog, dashboard and inventory.
- frontend/src/app/app.routes.ts loads components/pharmacy/workspace.ts, workspace.html and workspace.css on demand. nav.ts and dashboard.html link to operations. shop.ts and shop.html provide generic name search and prescription labels. services/storefront/storefront.service.ts uses existing authorization headers.
- backend-fastapi/tests/test_pharmacy.py and tests/test_store_orders.py cover branch isolation, transactions and catalog behavior.

## API

The base path is /stores/{store_code}/pharmacy. Access uses the existing authenticated owner or administrator check plus the PHARMACY master code. The browser can select only authorized branches.

| Method | Relative path | Action |
| --- | --- | --- |
| GET | / | Branch workspace, categories, purchases, batches and latest 200 movements |
| POST | /medicines | Create medicine and store product at zero stock |
| POST | /medicines/{id} | Edit medicine and publishing details |
| POST | /suppliers | Register branch supplier |
| POST | /purchases | Place a multi-line purchase order |
| POST | /purchases/{id}/receive | Record a supplier invoice with one or more batch receipts |
| POST | /purchases/{id}/cancel | Cancel an unreceived order |
| POST | /batches/{id}/adjust | Record stock action, reason or temperature |

## Review workflow

1. Open the pharmacy dashboard. Select Medicine master, choose a store category and add a medicine. Use a distinct brand and variant name. Enter prices per base unit including tax. Set the publication and prescription flags separately. Publishing is off by default.
2. Register a supplier under Procurement and place a purchase. At 10 units per strip and 5 strips per box, 2 boxes should order 100 base units.
3. Receive 3 strips on one invoice. Verify 30 units received, 70 outstanding, and a partial order. An invoice is unique per branch and supplier. Include all its lots in one receipt against one order. Unit cost is taken from the order. The invoice register reflects receipt cost, not payment or tax reconciliation.
4. Receive another lot with an earlier expiry. Batches sort by expiry then receipt ID. The earliest eligible batch is marked first. Availability excludes stock on and after the expiry date in India. Expiry warnings are configurable per medicine. Receipt lines, inventory balances and movement records are committed together.
5. Quarantine a batch and verify all receipts of that lot are unavailable. Release only after review. Recall is irreversible in the application. Damage and supplier returns remove units from the selected receipt. Temperature entries are manual records without sensor integration or automatic excursion detection. Stock at cost includes held and expired stock until physically removed.
6. Check Stock history for the staff ID, time, quantity change, resulting balance and reason. Manual edits of managed medicine quantities from ordinary inventory are blocked.
7. Open the shop and search for a published medicine by brand, generic name or barcode. Confirm stock and prescription labels. Pharmacy sales remain blocked pending Phase 4. Verify a Retail branch continues to use the existing shop.

## Verification and limits

The production Angular build and 31 backend tests passed. Re-run from backend-fastapi with python -m unittest tests.test_store_orders tests.test_stores_crud tests.test_pharmacy. Chrome checks opened the six operations screens with sample responses. A separate rollback-only local PostgreSQL test verified product creation, pack conversion, partial receipt, quarantine, and public availability. The movement trigger was checked separately. No QA products, suppliers, orders or invoices remain. A full browser workflow against a signed-in live account was not run.

Medicine manufacturers are recorded on the medicine. Supplier registration does not verify licences externally. Physical returns do not post financial credits. Rack assignment, dispensing, prescription verification, supplier settlement and financial reporting remain outside this phase.
