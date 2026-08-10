# PARKAR Project Memory

> Concise source of current project truth.
> Never store secrets or customer personal data here.

## Project Summary

PARKAR PMS is the parking-owner / operator portal for the PARKAR marketplace. Owners register locations, set capacity and pricing, manage bookings and walk-ins, run check-in/checkout, and view earnings. Driver App and Admin share one backend, database, booking engine and availability engine.

## Current Phase

Phase 3.4 first slice complete — admin parking approval (`under_review` → `active` | `rejected`). Map SDK / photos / resubmit still deferred.

## Active Task

None — admin parking approval first slice shipped.

## Current Architecture

- **Web:** `client/` — owner portal + role-gated `/admin/parking` review queue.
- **Mobile:** `mobile/` — Expo owner companion (status/note only; no admin UI).
- **Backend:** `server/` — `/auth/*`, `/owners/*`, `/parking/*`, `/admin/*`.

## Completed Work

- Phase 1–2: foundation, OTP auth, owner profile, UI polish.
- 2026-07-23: Parking onboarding wizard (web + mobile).
- 2026-07-23: Admin approve/reject — SQL `006`, `/admin/parking`, web queue.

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

## Important Documentation Links

- `documentation/features/admin-parking-approval.md`
- `documentation/features/parking-registration.md`
- `documentation/Docs/missed-during-development.md`
- `documentation/ui/design.md`

## Last Updated

2026-07-23 (Phase 3.4 admin parking approval)
