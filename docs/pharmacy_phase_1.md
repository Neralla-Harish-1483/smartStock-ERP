# Pharmacy phase 1 review

## Scope and impact

The public shop and owner workspace resolve the business from the individual store. A store can be Wholesale and still use Pharmacy. The owner role alone does not determine the experience. Retail, unassigned stores and other businesses retain the existing storefront. Existing shop links and QR codes keep their paths.

## Database and API

No new phase 1 tables or seed records are needed. This assumes the integer business type references on stores and onboarding requests from the earlier migrations. The Business Types group is 18 in this installation. Its Pharmacy master code must be PHARMACY. The numeric item ID is not hardcoded. Existing assigned codes still determine the sales gate if the master is subsequently deactivated.

In backend-fastapi/app/services/store_orders_service.py the existing routes now return additional fields.

- GET /public/stores/{store_code}/catalog exposes store.business_type_code for visible, active stores. Pharmacy returns accept_online_orders=false.
- GET /stores/mine exposes business_type_code for each authorized store.
- GET /stores/{store_code}/dashboard returns pharmacy metrics only for Pharmacy. The existing owner authorization runs before the dashboard is read. Sales count paid orders by payment date in India. Today and month to date are independent of the selected chart period. Stock at cost uses on-hand quantity and recorded purchase price. Missing prices contribute no value.
- Customer and POS order creation and completion of existing orders reject Pharmacy sales with HTTP 409. Cancellations remain available. Do not lift this gate until batch eligibility and prescription checks are enforced on the server.

Deploy the API before the UI. No new credentials, routes or permissions are required.

## Angular files

Under frontend/src, app/app.routes.ts opens components/pharmacy/shop-route.ts. The route loads one catalog and passes it to either components/storefront/storefront.ts or components/pharmacy/shop.ts. The pharmacy shop template and styles are in shop.html and shop.css. Search covers published names, descriptions, categories and barcodes. My list is local to this visit. No order, prescription or stock reservation is created.

services/storefront/storefront.service.ts manages the selected branch within the signed-in layout. components/home/home.ts, home.html and home.css host components/pharmacy/nav.ts. The dashboard is in components/pharmacy/dashboard.ts, dashboard.html and dashboard.css, selected by components/store-owner-dashboard/store-owner-dashboard.ts and its template. Existing store-owner-management pages and store-pos/store-pos.ts follow the selected store. Pharmacy POS redirects to overview. The dashboard reads live data on entry, period or branch change and manual refresh.

## Review checks

1. Visit /shop/STR-00011 and a visible Retail URL such as /shop/BTS2. Verify the pharmacy empty state and the original Retail shop respectively.
2. With published test products, search and filter, open details, save an item and inspect My list. Check a mobile viewport and keyboard navigation.
3. Sign in as an assigned owner and visit /store-dashboard. Switch periods, refresh, inspect stock, open the shop, then switch to a Retail branch. Confirm Retail navigation and billing return. Check that an unassigned store is denied.
4. Run python -m unittest tests.test_store_orders tests.test_stores_crud from backend-fastapi using the project environment. These cover the master code, onboarding, Retail orders, Pharmacy gating and store inventory.

## Status

Implemented locally for review. Browser checks use sample responses. Local PostgreSQL checks use rolled-back transactions. Full signed-in end-to-end acceptance remains pending. Phase 2 has not started. The catalog currently uses ordinary store products. Medicine-specific data, verified generic search, batches, racks, expiry, prescription upload and review, checkout, dispensing, payroll and finance remain in their assigned future phases. The dashboard omits metrics without a data source.
