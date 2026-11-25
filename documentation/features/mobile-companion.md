# Mobile companion (Expo)

## Status

Active — first slice (OTP login, dashboard shell, owner profile). Web `client/` unchanged.

## Purpose

Provide a React Native (Expo) owner app that uses the **same** PARKAR Express API as the web PMS portal.

## Users

Parking owners (same accounts as web).

## Scope

- Expo app under `mobile/`
- OTP request/verify via `/auth/*`
- Session via Bearer token in SecureStore (`sessionToken` from verify)
- Bottom tab shell: Home, Bookings, Alerts, Settings, Earnings
- Home hub (dashboard) + parking list/onboarding/profile stack screens
- Tab icons: SVG assets from approved line sheet (`src/assets/icons/*.svg`)
- Owner profile GET/PATCH
- Bookings / Alerts placeholders (Phase 5 / notifications later)
- StyleSheet + Reanimated UI polish (brand tokens, decor SVGs, motion)

## Out of Scope

- Replacing or rewriting `client/`
- Push notifications
- Native maps / parking registration UI
- Real SMS (still mock on server)
- GSAP on native (use Reanimated instead)

## Flows

Same as web authentication and owner profile; see `authentication.md` and `owner-profile.md`.

## Auth difference

| Client | Session transport |
|--------|-------------------|
| Web `client/` | httpOnly cookie |
| Mobile `mobile/` | `Authorization: Bearer` + SecureStore |

## Config

`EXPO_PUBLIC_API_BASE_URL` — see `mobile/.env.example` and `mobile/README.md`.

## Change History

| Date | Change |
|------|--------|
| 2026-07-23 | First slice: Expo scaffold, auth, dashboard, profile |
| 2026-07-23 | Locked to Expo SDK 54 |
| 2026-07-23 | Reanimated + decor assets (web UI parity) |
| 2026-11-24 | Removed unused NativeWind stack; StyleSheet-only styling |
| 2026-07-23 | Splash screen; cleaned login/dashboard/profile layout |
| 2026-11-22 | Upgraded to Expo SDK 58 (RN 0.88.1, React 19.3.0); splash via `expo-splash-screen` plugin only |
| 2026-11-22 | Login UI: solid deep-green welcome, minimal decor, single Get started → OTP sheet (new + returning) |
| 2026-11-22 | Replaced PNG logo/illustrations (white plates) with transparent SVG `BrandMark` + `AuthHeroArt` / `EmptyStateArt` |
| 2026-11-22 | Dashboard UI: gradient Manage CTA (TouchableOpacity), clearer shortcuts, avatar letter, sign-out chip, denser location rows |
| 2026-11-22 | BrandMark uses official `Pms_Icon.png`; `tone="onDark"` on headers/splash/welcome so mark is not dark-on-dark |
| 2026-11-22 | Bottom tabs: Add space, Bookings, Alerts, Settings, Profile (`MainTabs`); parking list/onboarding stay on root stack |
| 2026-11-22 | Tab icons aligned to approved line sheet (`parkar-icon-sheet.jpg` → Parking/Calendar/Bell/Filter/User) |
| 2026-11-22 | First tab retitled Home (house SVG); tabs load `src/assets/icons/*.svg` with `currentColor` tint |
| 2026-11-22 | UI polish pass: cleaner Home header, safe-area tab bar, quieter ScreenChrome, Settings sections, Coming soon panels |
| 2026-11-22 | Tab Profile → Earnings (wallet icon); Profile moved to root stack (Settings / avatar) |
