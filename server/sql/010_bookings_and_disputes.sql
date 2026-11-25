-- =============================================================================
-- 010_bookings_and_disputes.sql
-- Purpose: Booking monitor + dispute foundation for Admin Phase 4
-- Depends on: 005_parking_locations.sql, 002_auth_users.sql
-- Note: Full owner/driver booking product UI comes later; this enables Admin ops.
-- =============================================================================

CREATE TABLE IF NOT EXISTS pms.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parking_location_id UUID NOT NULL REFERENCES pms.parking_locations (id) ON DELETE RESTRICT,
  owner_user_id UUID NOT NULL REFERENCES pms.users (id) ON DELETE RESTRICT,
  driver_phone TEXT,
  driver_name TEXT,
  vehicle_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  owner_decision TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  checked_out_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  closed_by UUID REFERENCES pms.users (id),
  close_reason TEXT,
  close_proof_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT bookings_status_check CHECK (
    status IN (
      'pending',
      'confirmed',
      'rejected',
      'checked_in',
      'completed',
      'cancelled',
      'no_show',
      'closed_manual'
    )
  ),
  CONSTRAINT bookings_owner_decision_check CHECK (
    owner_decision IS NULL
    OR owner_decision IN ('accepted', 'rejected')
  )
);

CREATE INDEX IF NOT EXISTS bookings_owner_idx ON pms.bookings (owner_user_id);
CREATE INDEX IF NOT EXISTS bookings_location_idx ON pms.bookings (parking_location_id);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON pms.bookings (status);
CREATE INDEX IF NOT EXISTS bookings_starts_at_idx ON pms.bookings (starts_at DESC);

COMMENT ON TABLE pms.bookings IS
  'Marketplace bookings; Admin Phase 4 monitor first; full booking engine later';

CREATE TABLE IF NOT EXISTS pms.disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES pms.bookings (id) ON DELETE RESTRICT,
  opened_by_role TEXT NOT NULL DEFAULT 'admin',
  status TEXT NOT NULL DEFAULT 'open',
  reason TEXT NOT NULL,
  evidence_note TEXT,
  outcome TEXT,
  resolution_note TEXT,
  settlement_hold BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_by UUID REFERENCES pms.users (id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT disputes_opened_by_role_check CHECK (
    opened_by_role IN ('admin', 'owner', 'driver')
  ),
  CONSTRAINT disputes_status_check CHECK (
    status IN ('open', 'resolved')
  ),
  CONSTRAINT disputes_outcome_check CHECK (
    outcome IS NULL
    OR outcome IN ('favor_driver', 'favor_owner', 'split', 'other')
  )
);

CREATE INDEX IF NOT EXISTS disputes_status_idx ON pms.disputes (status);
CREATE INDEX IF NOT EXISTS disputes_booking_idx ON pms.disputes (booking_id);

COMMENT ON TABLE pms.disputes IS
  'Driver–owner dispute cases; settlement_hold hooks Phase 5 payouts';
