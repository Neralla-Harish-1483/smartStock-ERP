# Phase 7 pharmacy operations review

## Status and impact

Implemented locally. Pharmacy routes and the pharmacy storefront receive these changes. Retail uses its existing storefront. No customer messages, external courier requests or live deliveries were sent. The existing Phase 6 journal holds immutable delivery events. Apply the prior migrations first. No new schema or backfill is needed.

## Affected files and setup

- backend-fastapi/app/main.py, routes/pharmacy_operations.py, routes/pharmacy_sales.py and services/workforce_access.py register and secure the operations endpoints. backend-fastapi/tests/test_operations.py exercises access and state transitions.
- frontend/src/app/app.routes.ts, services/storefront/storefront.service.ts and components/pharmacy operations, nav, workforce, checkout and sales connect branches, role permissions and customer status.
- Pharmacy reader.ts, medicine-index.ts, shop, billing and workspace add local OCR and spelling search. frontend/package.json, package-lock.json and angular.json install and serve the local Tesseract worker, engine and English language data. Install locked dependencies with npm ci for a fresh checkout. Restart an older development server if new asset settings have not loaded. The current session has an ignored copy in public/ocr to support the existing server.

## Access and workflows

Owners and platform administrators retain store-level authorization. Branch Manager presets include insights and dispatch. Delivery Executive presets include deliver. Existing staff keep their saved grants. An owner can edit permissions on Team. Only grant Insights to people who may view branch sales. Finance is additionally required for profit and wholesale balances.

- GET /stores/{store_code}/pharmacy/operations/insights?month=YYYY-MM supplies monthly sales less refunds, optional profit, and current stock and credit alerts. Compare branches issues one authorized request per pharmacy. Select a chart bar for the amount or open a branch for details.
- Forecast counts units from sales in the last 28 completed local calendar days excluding refunded orders. The 14-day estimate rounds half this count up. Replenishment uses the highest of this projection, minimum stock and reorder level less eligible stock. Review open orders and unusual demand manually. Expiry uses each medicine's configured window. Reminders refresh in app on load or refresh, including overdue wholesale invoices and those due within seven days.
- GET /stores/{store_code}/pharmacy/operations/deliveries lists paid home deliveries. POST to deliveries/{ticket_id} records assignment, transit, completion or failure. Dispatchers choose a linked driver or enter an external carrier name and tracking reference. Drivers only see their own active stops. Customers refresh order history to see delivery status. Carrier updates are manual. No provider credentials, automated booking or live location tracking are configured.
- Storefront and POS search index brand and generic names. One-edit spelling matches appear only after exact search fails for alphabetic queries of five or more characters. No automatic addition of approximate matches.
- Reviewers can read existing authorized prescription images. Procurement staff can read invoice images. Tesseract runs locally on demand. Draft text is transient, has no automatic effect on transactions and can misread handwriting and numbers. The prescription approval screen requires a human check of extracted text, with the existing independent pharmacist authorization and review checks still enforced server-side.

## Tests and review

51 backend tests passed. Rollback-only PostgreSQL tests verified stock and payment alerts and carrier dispatch through delivery. Chrome checked the insights, dispatch, invoices and retail routes against sample responses. Test spelling, barcode mismatch, restricted branch access and human OCR verification with your branch roles before deployment. Confirm the forecast window and reminder timing with branch staff.
