-- =============================================================================
-- 012_media_storage.sql
-- Purpose: Link Supabase Storage images to profiles and parking locations
-- Buckets: PfpImg (profile), SpaceImg (parking space photos)
-- Depends on: 004_owner_profiles.sql, 005_parking_locations.sql
-- =============================================================================

ALTER TABLE pms.owner_profiles
  ADD COLUMN IF NOT EXISTS avatar_path TEXT;

ALTER TABLE pms.owner_profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

COMMENT ON COLUMN pms.owner_profiles.avatar_path IS
  'Supabase Storage object path in PfpImg bucket';

COMMENT ON COLUMN pms.owner_profiles.avatar_url IS
  'Public URL for profile avatar (PfpImg)';

CREATE TABLE IF NOT EXISTS pms.parking_location_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id UUID NOT NULL
    REFERENCES pms.parking_locations (id) ON DELETE CASCADE,
  owner_user_id UUID NOT NULL
    REFERENCES pms.users (id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT parking_location_images_sort_order_check CHECK (sort_order >= 0)
);

CREATE INDEX IF NOT EXISTS parking_location_images_location_idx
  ON pms.parking_location_images (parking_location_id, sort_order, created_at);

CREATE INDEX IF NOT EXISTS parking_location_images_owner_idx
  ON pms.parking_location_images (owner_user_id);

COMMENT ON TABLE pms.parking_location_images IS
  'Parking space photos stored in Supabase SpaceImg bucket';
