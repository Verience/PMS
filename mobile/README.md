# PARKAR PMS — Mobile (Expo)

Owner companion app that talks to the same `server/` API as the web portal (`client/`).

## Stack

| Item | Choice |
|------|--------|
| Runtime | Expo SDK 58 |
| Language | JavaScript |
| Styling | StyleSheet + brand tokens (`src/theme/colors`) |
| Motion | React Native Reanimated |
| Decor | SVG/PNG under `src/assets/` |
| Auth | OTP APIs; `Authorization: Bearer` + SecureStore |
| API | `EXPO_PUBLIC_API_BASE_URL` → shared Express backend |

## Quick start

1. Start the API (`server/`) on port 3000 with Postgres up.
2. In this folder:

```bash
cd mobile
cp .env.example .env
npm install
npx expo start -c
```

3. Open in Expo Go (scan QR) or press `a` / `i` for emulator/simulator.

Use a **clear cache** (`-c`) after changing Babel / Metro config or `.env`.

### API connectivity (permanent setup)

Keep `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3000` in `.env`. Do **not** hard-code `10.0.2.2` or your LAN IP — `src/api/baseUrl.js` rewrites it at runtime:

| Where you run the app | Resolved host |
|-----------------------|---------------|
| iOS Simulator | `127.0.0.1` |
| Android Emulator | `10.0.2.2` (or Metro LAN IP) |
| Physical device (Expo Go) | PC LAN IP from Expo/Metro |

Checklist when you still see “Could not reach the API”:

1. PMS server running with `HOST=0.0.0.0` on port **3000** (`cd server && npm run dev`).
2. Phone/emulator on the **same Wi‑Fi** as the PC (for a physical device).
3. Restart Expo after `.env` changes: `npx expo start -c`.
4. Optional emulator helper: `npm run api:adb` (also runs via `npm run android`).

Only override `.env` for staging/production HTTPS URLs.

### Dev OTP

Same as web: mock OTP in server logs, or `DEV_OTP_FIXED=000000` in `server/.env`.

## Screens

- Splash (branded cold start + native splash `#0E3B35`)
- Login (centered brand, sparse decor, OTP form)
- **Main tabs:** Home · Bookings · Alerts · Settings · Earnings (SVG icons from `src/assets/icons/`)
- Home hub (dashboard stats, manage/add parking, recent locations)
- Bookings / Alerts / Earnings (placeholders until later phases)
- Settings (sign out + preference stubs; Profile via stack)
- Profile (GET/PATCH `/owners/me/profile` — stack screen from Settings / Home avatar)
- Parking list + onboarding wizard (stack above tabs)

## Auth difference vs web

| Client | Session |
|--------|---------|
| `client/` (web) | httpOnly cookie `parkar_session` |
| `mobile/` (native) | `sessionToken` → SecureStore → `Authorization: Bearer` |

Both use the same `/auth/*`, `/owners/*`, and `/parking/*` routes.

## UI parity notes

Web uses Tailwind v4 + GSAP. Mobile uses StyleSheet + Reanimated for brand tokens and decor.

## Parking onboarding

Same step model as web. Draft saves on Continue (`PATCH`); final Submit → `under_review`. After admin review, list shows `active` or `rejected` (+ review note). See `documentation/features/parking-registration.md` and `admin-parking-approval.md`.
