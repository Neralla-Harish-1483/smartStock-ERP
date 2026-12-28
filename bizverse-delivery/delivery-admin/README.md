# BizVerse Go Admin

## Android local development

The Android app connects to `http://localhost:8001` by default. With the phone connected to this PC over USB and USB debugging enabled, forward the API port:

```powershell
adb reverse tcp:8001 tcp:8001
```

Start the delivery API on this PC at port 8001. The API must have a configured `DATABASE_URL`, PostGIS installed on PostgreSQL, migrations applied, and a `JWT_SECRET_KEY`. The allowed origins must include `https://localhost`.

The Android network security config permits cleartext HTTP only for `localhost`, for this USB-tunnelled development setup. Use HTTPS for any remotely hosted API.

## Build and install

```powershell
npm install
npm run android:apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
