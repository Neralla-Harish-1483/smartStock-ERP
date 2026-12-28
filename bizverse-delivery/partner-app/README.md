# BizVerse Go Partner

The partner app connects to the BizVerse Go delivery API. A new partner can apply with a mobile number, password, and vehicle. The application is saved in the `smartstock.partners` table and must be approved before the partner can go online.

## API connection

The app reads `EXPO_PUBLIC_DELIVERY_API_URL` at build time. If it is not set, the app uses `http://127.0.0.1:8001/api/v1/delivery`; for a USB connected Android phone, forward the delivery API port with `adb reverse tcp:8001 tcp:8001`. Set a reachable HTTPS API URL for a deployed build. The API address is not displayed in the app.

The API must have `PUBLIC_PARTNER_TENANT_ID` set to the same tenant configured as `BIZVERSE_GO_DELIVERY_TENANT_ID` in SmartStock FastAPI. Review and apply the delivery API Alembic revisions through `20261227_05` before starting the partner API.

## Partner flow

1. Apply in the app. The API stores the account as `SUBMITTED` and returns a partner session.
2. Review and approve the application in the delivery workspace.
3. Sign in, grant foreground location permission, then go online.
4. The app sends the partner's current location and polls for short-lived offers.
5. Accept a retail delivery, follow the pickup and drop-off states, and verify each hand-off with its code.
6. Verified deliveries create an earning ledger entry. Partners can request a settlement review from Earnings.

Actual UPI or bank payouts require a configured provider and are not initiated by the current delivery API.
