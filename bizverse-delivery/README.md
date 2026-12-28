# BizVerse Go

**Every Business. Every Doorstep.**

BizVerse Go is an independently deployable delivery platform for the BizVerse ecosystem. Its partner application, administration portal, and delivery API live here; existing BizVerse business modules remain in their current locations.

## Phase 1 foundation

| Component | Path | Development command |
| --- | --- | --- |
| Partner app | `partner-app/` | `npm install`, then `npm start` |
| Delivery admin | `delivery-admin/` | `npm install`, then `npm start` |
| Delivery API | `delivery-api/` | `python -m uvicorn app.main:app --reload` from `delivery-api/` |
| Database design and migrations | `database/` | See `database/README.md` |
| Shared contracts | `shared/` | OpenAPI source and generated client contracts |

The partner app includes a locally interactive onboarding and delivery preview. The delivery API includes tenant-scoped quoting, requests, dispatch, assignment, lifecycle, outbox, and live tracking endpoints. Partner identity provisioning, push providers, secure document storage, and finance remain follow-up work.

## Phase 4 BizVerse integration

The existing Angular storefront now previews the delivery API fee from a customer location pin, submits delivery coordinates with the store order, and shows account-protected delivery state, ETA, partner location, and delivery OTP. The existing store dashboard includes a delivery operations queue with an owner-only retry action. BizVerse FastAPI keeps service credentials server-side and proxies short-lived customer tracking access.

Before enabling the integration, apply `../DataBase-Tables/migrations/bizverse_go_phase4_delivery_integration.sql`, configure the server variables in `../backend-fastapi/BIZVERSE_GO_DELIVERY.md`, and make sure every delivery-enabled store has pickup coordinates. Customer status refreshes are in-app polling; push and SMS providers remain unconfigured.

## Local setup

### API

```powershell
cd delivery-api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

The API health endpoint is `/api/v1/delivery/health`; interactive OpenAPI docs are at `/docs`. No database connection is made by the foundation health endpoint.

### Partner app

```powershell
cd partner-app
npm install
npm start
```

Use Expo's `npx expo install --fix` after dependency installation to align Expo modules with the selected SDK. A native development build will be needed for location, secure storage, camera, notifications, and other native integrations.

### Delivery admin

```powershell
cd delivery-admin
npm install
npm start
```

## Security and integration boundary

- Do not place secrets in source control or use the legacy backend's database credentials/JWT key.
- The delivery API must authenticate service-to-service requests and enforce tenant scope before accessing delivery records.
- Partner documents and precise location data must not be served from a public static directory.
- Delivery migrations are additive and isolated from existing BizVerse migrations. Review every migration and rollback against a disposable database before applying it anywhere else.
- Existing order, store, and customer IDs are integration references; delivery does not create copies of those master records.

See `database/README.md` and `database/erd.mmd` for the initial data boundary and planned entities.
