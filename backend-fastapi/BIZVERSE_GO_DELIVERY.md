# BizVerse Go order integration

Phase 4 adds a server-to-server adapter from customer store orders to the separately deployed delivery API.

## Configure

Set these variables in the FastAPI service environment:

```dotenv
BIZVERSE_GO_DELIVERY_API_URL=https://delivery-api.example.com
BIZVERSE_GO_DELIVERY_TENANT_ID=<tenant UUID configured in BizVerse Go>
BIZVERSE_GO_DELIVERY_JWT_SECRET=<same 32+ character secret used by delivery-api>
BIZVERSE_GO_DELIVERY_JWT_ISSUER=bizverse-go-delivery
BIZVERSE_GO_DELIVERY_ZONE=DEFAULT
BIZVERSE_GO_DELIVERY_OTP_SECRET=<independent 32+ character secret>
BIZVERSE_GO_CUSTOMER_TRACKING_SECRET=<independent 32+ character secret>
```

The delivery URL must use HTTPS outside local development. Keep all secrets in the deployment secret manager; never place them in Angular runtime config or source control. The JWT secret and issuer must match the delivery API configuration. Pricing rules and the default zone must exist in the delivery tenant.

## Database

Apply `DataBase-Tables/migrations/bizverse_go_phase4_delivery_integration.sql` to the BizVerse database before deploying this backend. It adds the linked delivery ID/state and destination coordinates to `t_store_orders`. The rollback statements are comments at the bottom of the migration and must only be used after stopping the Phase 4 backend.

Stores using BizVerse Go need valid decimal latitude/longitude in their existing store record. Customer delivery checkout requests browser location permission, keeps the typed address for the courier, and previews the server-calculated fee before order submission.

## Behavior

- Delivery requests use the BizVerse order number as external order ID and an idempotency key derived from that number.
- After the retail order commits and its delivery request is created or recovered, FastAPI starts delivery dispatch. Eligible nearby partner offers are created in the same `smartstock` delivery tables; the partner app polls and accepts offers through the delivery API.
- Signed-in tracking is account-scoped; guest tracking uses a signed expiring order link. Both are proxied by BizVerse FastAPI, so the delivery-service access token is never sent to the browser.
- Guest delivery checkout returns a 24-hour order-and-store-scoped tracking link. The link is validated by BizVerse FastAPI and the delivery service token remains server-side.
- Customers see delivery state, ETA, partner location, and a deterministic delivery OTP. The OTP value is generated with the independent OTP secret and the delivery API stores only its HMAC digest.
- Store owners can retry a delivery link from Delivery operations. Cancelling a still-new customer order sends a cancellation to BizVerse Go.
- If the delivery API cannot be reached after the BizVerse order has committed, the order is retained with `SYNC_PENDING` and can be retried from the owner dashboard.
- A failed remote cancellation is retained as `CANCEL_SYNC_PENDING` and can be retried from Delivery operations.
- Delivery completion updates BizVerse fulfilment and reserved inventory. Payment reconciliation remains separate.
- Partner earnings are recorded in the delivery wallet ledger after verified delivery. Partners can request settlement review. This integration does not move money through UPI or a bank; connect a payout provider before treating a settlement as an automatic transfer.
- Customer status notifications refresh in-app while the storefront account is open. Push/SMS providers are not configured in this phase.
