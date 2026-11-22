-- =============================================================================
-- 007_admin_email_password.sql
-- Purpose: Admin email + password credentials (separate from owner OTP)
-- Depends on: 002_auth_users.sql, 006_admin_parking_review.sql
-- =============================================================================

-- Owners keep phone OTP; Admin accounts use email + password_hash.
ALTER TABLE pms.users
  ALTER COLUMN phone DROP NOT NULL;

ALTER TABLE pms.users
  ADD COLUMN IF NOT EXISTS email TEXT;

ALTER TABLE pms.users
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Unique email when set (admins)
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
  ON pms.users (lower(email))
  WHERE email IS NOT NULL;

COMMENT ON COLUMN pms.users.email IS 'Admin login email (OTP owners typically leave null)';
COMMENT ON COLUMN pms.users.password_hash IS 'scrypt password hash for Admin email login; never store plain passwords';

-- Local create example (prefer: npm run admin:create from server/):
-- INSERT INTO pms.users (email, password_hash, role, status, display_name)
-- VALUES ('admin@parkar.local', '<hash from script>', 'admin', 'active', 'PARKAR Admin');
