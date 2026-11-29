-- =============================================================================
-- 011_parking_operations.sql
-- Purpose: Owner operations on a live listing (Phase 4 first slice)
-- Depends on: 005_parking_locations.sql
-- Address and map fields are unchanged.
-- =============================================================================

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS bookings_paused BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS blocked_spots INTEGER NOT NULL DEFAULT 0;

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS maintenance_spots INTEGER NOT NULL DEFAULT 0;

ALTER TABLE pms.parking_locations
  DROP CONSTRAINT IF EXISTS parking_locations_blocked_spots_check;

ALTER TABLE pms.parking_locations
  ADD CONSTRAINT parking_locations_blocked_spots_check CHECK (blocked_spots >= 0);

ALTER TABLE pms.parking_locations
  DROP CONSTRAINT IF EXISTS parking_locations_maintenance_spots_check;

ALTER TABLE pms.parking_locations
  ADD CONSTRAINT parking_locations_maintenance_spots_check CHECK (
    maintenance_spots >= 0
  );

COMMENT ON COLUMN pms.parking_locations.bookings_paused IS
  'When true, the listing does not accept new bookings';

COMMENT ON COLUMN pms.parking_locations.blocked_spots IS
  'Spots held back temporarily by the owner';

COMMENT ON COLUMN pms.parking_locations.maintenance_spots IS
  'Spots unavailable for repair';
