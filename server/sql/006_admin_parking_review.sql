-- =============================================================================
-- 006_admin_parking_review.sql
-- Purpose: admin role + parking review audit fields (Phase 3.4)
-- Depends on: 002_auth_users.sql, 005_parking_locations.sql
-- Local promote example (no secrets in repo):
--   UPDATE pms.users SET role = 'admin' WHERE phone = '+91XXXXXXXXXX';
-- =============================================================================

ALTER TABLE pms.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE pms.users ADD CONSTRAINT users_role_check
  CHECK (role IN ('owner', 'manager', 'attendant', 'accountant', 'admin'));

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS review_note TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES pms.users (id);

CREATE INDEX IF NOT EXISTS parking_locations_under_review_idx
  ON pms.parking_locations (updated_at DESC)
  WHERE status = 'under_review';

COMMENT ON COLUMN pms.parking_locations.review_note IS
  'Admin reject reason (or cleared on approve)';
COMMENT ON COLUMN pms.parking_locations.reviewed_by IS
  'Admin user id who last approved or rejected';
