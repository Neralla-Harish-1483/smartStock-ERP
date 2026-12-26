# Phase 3 review — rack management

Implemented locally. The pharmacy branch is the boundary for locations and quantities. Existing product and batch IDs remain unchanged. Retail and other business types keep the existing store screens. No dispensing workflow is enabled.

## Operator walkthrough

1. Select a Pharmacy branch on the owner dashboard. Open **Medicine management → Rack map and QR**.
2. Choose **+ Zone** and enter A. Add rack R03 with two shelves and four bins each. Expand **Design floor layout**, select the rack and choose a position. Selecting an occupied position swaps the two racks. The map has 36 positions per zone. Racks can also remain unplaced. Use **+ Shelf** and **+ Bin** to extend a rack.
3. Open **Unassigned** after receiving goods. Assign a portion of one receipt to A/R03/S02/B04. Move some units to another bin, then review **History**. The sum of assigned and unassigned stock must match the receipt balance. Damage and supplier returns require a source with sufficient stock. They reduce both the batch and the selected location in one transaction.
4. Select a rack, shelf or bin to view the contained stock. **QR label** generates a downloadable PNG for that selection. Labels contain a branch and a location ID. They do not contain item details, stock levels or credentials. Use a reachable deployment URL before printing labels for phones. A localhost link only works on the machine serving the app.
5. Scan while signed in. Supported browsers can use the camera on a secure origin with permission. A USB scanner or a pasted URL or path works without camera access. Switch to the matching branch before pasting labels. A link opened in a new tab checks branch access before displaying results.
6. Press **F4** on the rack page, search by name, generic, manufacturer or barcode, and press **Enter** to open the first result. Use **↑ / ↓** to inspect alternative lots and **Esc** to close. Use **Locate** from inventory, order details, medicine and batch rows. The selected bin and shelf are highlighted. Upload a photo on the medicine master row. A cross is shown if no photo is available.
7. Pharmacy POS routes to medicine search pending Phase 4. Checkout remains blocked. Rack transfers preserve recall, quarantine and expiry states. Staff can move held stock physically without releasing it.

## Implementation

- DataBase-Tables/migrations/pharmacy_phase_3.sql adds t_pharmacy_locations, t_pharmacy_placements and t_pharmacy_transfers plus a PostgreSQL trigger rejecting edits, deletes and truncation of transfer history. Apply after phase 2. Applied to local mydb.smartstock. Existing quantities begin unassigned. Only the latest 200 events are shown in the rack view.
- Under backend-fastapi/app, databasemodels/pharmacy.py, models/pharmacy.py and routes/pharmacy.py define the records, forms and routes. services/pharmacy_racks.py implements branch locking, balance checks and lookup. services/pharmacy.py integrates batch adjustments. services/store_orders_service.py provides product IDs and generic names and permits photo updates for batch-managed items.
- Under frontend/src, app/app.routes.ts and components/pharmacy/nav.ts expose the page. components/pharmacy/racks.ts, racks.html, racks.css and locator.ts implement the layout, search, QR and popup. The pharmacy workspace, store-owner-management, store-pos and services/storefront/storefront.service.ts integrate these controls.

The existing authenticated store owner and admin checks apply to every endpoint under /stores/{store_code}/pharmacy.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /locations | Branch layout, stock by receipt and recent movements. Optional product_id limits lookup to a medicine. |
| POST | /locations | Add a child under the selected parent, optionally generating shelves and bins. |
| POST | /locations/layout | Set or swap a rack position. |
| POST | /locations/move | Transfer positive whole base units. A null source or destination denotes unassigned stock. |
| POST | /batches/{id}/adjust | Damage and returns accept source_id for the originating bin. |

## Verification

Run python -m unittest tests.test_store_orders tests.test_stores_crud tests.test_pharmacy from backend-fastapi. Regression coverage includes split balances, overspending, cross-branch rejection, invalid hierarchy, rack swaps, holds, photo lookup and stock adjustments. Local PostgreSQL testing used a rolled-back transaction. Browser checks used sample responses. Physical camera scanning, label printing and a live signed-in user workflow require acceptance testing.
