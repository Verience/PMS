-- =============================================================================
-- 009_admin_listing_suspend_need_docs.sql
-- Purpose: Listing need_more_documents + suspend/restore (Phase 3)
-- Depends on: 005_parking_locations.sql, 006_admin_parking_review.sql
-- =============================================================================

ALTER TABLE pms.parking_locations
  DROP CONSTRAINT IF EXISTS parking_locations_status_check;

ALTER TABLE pms.parking_locations
  ADD CONSTRAINT parking_locations_status_check CHECK (
    status IN (
      'draft',
      'under_review',
      'need_more_documents',
      'approved',
      'rejected',
      'active',
      'suspended'
    )
  );

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT;

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

ALTER TABLE pms.parking_locations
  ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES pms.users (id);

COMMENT ON COLUMN pms.parking_locations.suspension_reason IS
  'Admin reason when listing is suspended';
