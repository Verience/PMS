# PARKAR Project Memory

> Concise source of current project truth.
> Never store secrets or customer personal data here.

## Project Summary

PARKAR PMS is the parking-owner / operator portal for the PARKAR marketplace. Owners register locations, set capacity and pricing, manage bookings and walk-ins, run check-in/checkout, and view earnings. Driver App and Admin share one backend, database, booking engine and availability engine.

## Current Phase

Phase 3.4 first slice complete — admin parking approval (`under_review` → `active` | `rejected`). Map SDK / photos / resubmit still deferred.

## Active Task

None — mobile UI polish pass shipped (2026-11-22).

## Current Architecture

- **Web:** `client/` — owner portal + role-gated `/admin/parking` review queue.
- **Mobile:** `mobile/` — Expo owner companion (status/note only; no admin UI).
- **Backend:** `server/` — `/auth/*`, `/owners/*`, `/parking/*`, `/admin/*`.

## Completed Work

- Phase 1–2: foundation, OTP auth, owner profile, UI polish.
- 2026-07-23: Parking onboarding wizard (web + mobile).
- 2026-07-23: Admin approve/reject — SQL `006`, `/admin/parking`, web queue.
- 2026-08-10: Mobile dashboard UI — app-style hub (stats, recent list, CTAs).
- 2026-11-22: Mobile Expo SDK 54 → 58 (`expo@^58`, RN `0.88.1`, React `19.3.0`).
- 2026-11-22: Mobile login — welcome hero + sliding auth sheet (brand greens; OTP unchanged).
- 2026-11-22: Transparent SVG brand mark / hero art — dropped PNG plates with white/gray backgrounds.

## Feature Status

| Feature | Status |
|---------|--------|
| Authentication / OTP | First slice (mock SMS) |
| Owner profile | First slice (KYC/bank deferred) |
| Parking registration | Onboarding wizard (draft → under_review) |
| Admin parking approval | First slice (approve → active, reject + note) |

## Next Tasks

1. Map SDK / photo uploads (remaining Phase 3 deferrals).
2. Owner resubmit after reject.
3. KYC/bank profile; real SMS vendor when chosen.
4. Phase 4 availability / management.

## Recent UI

- 2026-11-22: Mobile tabs — Home / Bookings / Alerts / Settings / Earnings (wallet); Profile via Settings or Home avatar (stack).
- 2026-11-22: Mobile UI polish — safe-area tab bar, quieter chrome, Settings sections, coming-soon panels.
- 2026-11-22: Mobile `BrandMark` — official `Pms_Icon.png` with `tone="onDark"` plate on deep-green chrome.
- 2026-11-22: Mobile `DashboardScreen` — gradient Manage CTA, shortcut tiles, recent locations.
- 2026-11-22: Mobile `LoginScreen` — solid deep-green welcome, minimal hero mark, single Get started → OTP sheet.
- 2026-08-10: Mobile `DashboardScreen` — operational hub: Live/In review/Drafts stats, recent locations with status chips, add/manage CTAs, profile avatar shortcut.

## Important Documentation Links

- `documentation/features/admin-parking-approval.md`
- `documentation/features/parking-registration.md`
- `documentation/Docs/missed-during-development.md`
- `documentation/ui/design.md`

## Last Updated

2026-11-22 (Earnings tab replaces Profile)
