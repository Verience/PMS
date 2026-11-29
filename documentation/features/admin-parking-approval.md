# Admin parking approval

## Status

Active — Phase 3.4 first slice (approve / reject submitted listings).

## Purpose

Let PARKAR ops (`admin` role) review owner-submitted parking locations and either activate them or reject with a reason.

## Users and Roles

| User | Access |
|------|--------|
| Admin (`users.role = admin`) | List queue, view any location, approve, reject |
| Owner | Sees resulting `active` / `rejected` (+ review note); cannot call admin APIs |

## Scope

- Status: `under_review` → `active` (approve) or `rejected` (reject + reason)
- Web admin queue + detail at `/admin/parking`
- Owner list shows status and rejection note
- Mobile owner list shows status / note only (no admin UI)

## Out of Scope

- Intermediate `approved` status (unused)
- Need-more-documents workflow
- Suspend / disable already-active listings
- Owner resubmit-after-reject path
- Photos / KYC checklist in review UI
- Separate Admin product app

## User Flow

```text
Owner submits (under_review)
  → Admin opens /admin/parking
  → Opens detail
  → Approve → active
     or Reject + reason → rejected
  → Owner list reflects status (+ reviewNote if rejected)
```

## Business Rules

| Rule | Value |
|------|--------|
| Approve / reject only from | `under_review` |
| Reject | `reason` required (non-empty, max 500) |
| Approve | Clears `review_note`; sets `reviewed_at`, `reviewed_by` |
| Reject | Sets `review_note`, `reviewed_at`, `reviewed_by` |
| Owners | Cannot set status to active / approved / rejected |
| AuthZ | `requireAuth` + `requireAdmin` on all `/admin/*` |

## UI States

| State | Behavior |
|-------|----------|
| Queue loading | Fetch under_review (default) |
| Queue empty | Message — no pending reviews |
| Detail | Read-only summary + Approve / Reject |
| Rejecting | Reason required; disable buttons while saving |
| Forbidden | Non-admin redirected from `/admin/*` |

## API Endpoints

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| `GET` | `/admin/parking/locations?status=` | Admin | Default `under_review` |
| `GET` | `/admin/parking/locations/:id` | Admin | Any owner’s location |
| `POST` | `/admin/parking/locations/:id/approve` | Admin | → `active` |
| `POST` | `/admin/parking/locations/:id/reject` | Admin | body `{ "reason": "..." }` → `rejected` |

Owner location JSON also includes `reviewNote`, `reviewedAt` when present.

## Database Impact

[`server/sql/006_admin_parking_review.sql`](../../server/sql/006_admin_parking_review.sql):

- `pms.users.role` allows `admin`
- `review_note`, `reviewed_at`, `reviewed_by` on `pms.parking_locations`

Promote a test admin (local only):

```sql
UPDATE pms.users SET role = 'admin' WHERE phone = '+91XXXXXXXXXX';
```

## Validation Rules

- Reject `reason`: required string, trimmed, 1–500 chars
- `status` query: optional; allowed `under_review` \| `active` \| `rejected` \| `draft` \| `approved`

## Authorization Rules

- Session required
- `req.user.role === 'admin'` or `FORBIDDEN` 403
- Owner `/parking/*` remains owner-scoped

## Security Risks

| Risk | Mitigation |
|------|------------|
| Privilege escalation | Server-side `requireAdmin`; UI gate is not auth |
| Status abuse | Transitions only via admin endpoints from `under_review` |
| Audit gap | Persist `reviewed_by` / `reviewed_at`; log actions |

## Error States

| Code | HTTP | When |
|------|------|------|
| `UNAUTHORIZED` | 401 | No session |
| `FORBIDDEN` | 403 | Not admin |
| `NOT_FOUND` | 404 | Unknown id |
| `VALIDATION_ERROR` | 400 | Missing / invalid reject reason |
| `CONFLICT` | 409 | Not currently `under_review` |

## Testing Requirements

- Non-admin → 403 on `/admin/*`
- Admin list sees submitted location
- Approve → `active`; reject → `rejected` + note
- Owner cannot approve via owner routes

## Rollback Plan

- Unmount `/admin` router
- Keep columns (non-destructive)

## Change History

| Date | Change |
|------|--------|
| 2026-07-23 | First slice: admin role, approve/reject APIs, web queue |
