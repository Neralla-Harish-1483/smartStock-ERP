# Pharmacy phase 4 review

Implemented locally for review. This supersedes the phase 1 checkout restriction for the dedicated pharmacy workflow. Legacy POS and retail checkout endpoints continue to reject Pharmacy sales. Retail keeps its existing interface.

## Try the workflow

1. Sign in as a branch owner. Under Pharmacy, open **Cash counter** and enter the opening cash amount. Counters belong to one user and one branch.
2. Open **POS billing**. Use F2 to search by brand, generic, manufacturer or barcode. Enter adds an exact barcode or single match. F4 locates the first result. Voice search uses the browser speech service where supported. Use only medicine names.
3. Select units, strips or boxes. Leave the batch on FEFO or choose an eligible receipt. Hold the bill. Review it immediately or reopen it later. An offline draft stores only item IDs, quantities, pack choices and batch selections for the current browser tab. Restore it after reconnecting. The server must validate stock and approval before any sale. A draft or request never reserves stock.
4. For a prescription-required item, enter the patient and contact details and attach a JPEG or PNG up to 5 MB. The same branch workflow receives signed-in shop requests for pickup or delivery. The customer can review status, repeat a completed order with fresh checks, print a receipt and download a calendar reminder. Previously entered patient names are offered for family orders.
5. **Prescriptions → Manage branch pharmacist access** is restricted to Super Admin and Admin accounts. Independently verify the pharmacist and registration, then enter their existing branch-authorized username, registration and expiry date. Administrators cannot grant themselves access. No account was authorized during implementation. This feature records an administrator's verification and does not consult an external registry.
6. A designated reviewer opens the private image, checks the patient and ordered medicines, records a note and rejects or approves that specific order. Approval requires a valid-through date. The original line items cannot be substituted. A changed product or price requires a fresh order. No AI review is used.
7. In **Orders and invoices**, select a ready or approved request. Confirm the payment method and, if authorized, an optional discount. Record cash, card or UPI after collection. A credit invoice requires a mobile number and owner or administrator permission. Record later collection against that invoice. Print, save to PDF, share using the device share sheet or download text.
8. A full return records the refund after staff process payment externally. Keep the goods separate from available stock. The system does not reintroduce returned medicines into inventory. Close the cash counter with counted cash to see the variance.

## Data and API impact

Apply DataBase-Tables/migrations/pharmacy_phase_4.sql after phases 2 and 3. It was applied to the local smartstock schema. The new tables are t_pharmacy_reviewers, t_pharmacy_tickets, t_pharmacy_counters and t_pharmacy_sale_events. The migration installs the append-only event trigger. Prescription images are private database fields. They are excluded from queue responses, public files and invoices. Authorized pending-image reads are logged and served with no-store headers.

The staff base path is /stores/{store_code}/pharmacy/sales. The customer base path is /public/stores/{store_code}/pharmacy/requests.

| Method | Route within base | Purpose |
| --- | --- | --- |
| GET, POST | Customer base | Account history and multipart order request |
| GET, POST | Staff base | Branch queue, permissions, counter and held bills |
| POST | /counter | Open and reconcile a counter |
| POST | /reviewers and /reviewers/{id}/revoke | Assign or revoke verified reviewer access |
| GET, POST | /{id}/image and /{id}/review | Private document and pharmacist decision |
| POST | /{id}/pay and /{id}/collect | Invoice settlement and credit collection |
| POST | /{id}/cancel and /{id}/refund | Cancel an unpaid request or record a full return |

The store row is locked while posting stock and financial changes. Checkout rechecks eligibility, expiry, recall, quarantine, approved quantities, prices and branch permissions. It records the order, invoice, payment event, batch deductions, bin deductions and inventory balances together. Duplicate settlements fail. Only products with a pharmacy medicine record are billable.

## Files

- backend-fastapi/app/main.py registers the router. The databasemodels, models, routes and services directories each include pharmacy_sales.py. The existing services/store_orders_service.py supplies pharmacy catalog identifiers and dashboard counts.
- frontend/src/app/app.routes.ts and services/storefront/storefront.service.ts connect the new screens. Under components/pharmacy, billing.ts, billing.html and billing.css implement the staff workspace. checkout.ts, checkout.html and checkout.css implement customer checkout. sales.ts shares invoice display and request types. nav.ts, dashboard.html, shop.ts and shop.html integrate the workflow. components/store-pos/store-pos.ts routes pharmacy branches to the dedicated POS.
- backend-fastapi/tests/test_pharmacy.py and tests/test_store_orders.py cover sales and existing store behavior.

## Verification and boundaries

Run python -m unittest tests.test_store_orders tests.test_stores_crud tests.test_pharmacy from backend-fastapi. The 43 tests cover branch and customer separation, pharmacist access and expiry, replay prevention, stock changes after hold, FEFO, split-bin deductions, counter variance, credit and returns. The Angular production build passed. Headless Chrome checks used sample API responses. A rollback-only PostgreSQL test verified a 27-unit invoice and counter reconciliation. No sample sales or reviewer grants remain.

A live signed-in pharmacist and customer acceptance test is still pending. Payments and refunds are manual records. This phase does not include a payment gateway, line-level refunds, offline dispensing, delivery-provider tracking or external licence verification. Before using real patient records, review deployment access, document retention, storage and operating procedures with the responsible pharmacy team. Phase 5 has not started.
