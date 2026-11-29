-- =============================================================================
-- 008_admin_applications_kyc.sql
-- Purpose: Owner application review fields + KYC cases + admin audit (Phase 2)
-- Depends on: 004_owner_profiles.sql, 007_admin_email_password.sql
-- =============================================================================

ALTER TABLE pms.owner_profiles
  DROP CONSTRAINT IF EXISTS owner_profiles_status_check;

ALTER TABLE pms.owner_profiles
  ADD CONSTRAINT owner_profiles_status_check CHECK (
    profile_status IN (
      'draft',
      'under_review',
      'need_more_documents',
      'verified',
      'rejected',
      'suspended'
    )
  );

ALTER TABLE pms.owner_profiles
  ADD COLUMN IF NOT EXISTS review_note TEXT;

ALTER TABLE pms.owner_profiles
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

ALTER TABLE pms.owner_profiles
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES pms.users (id);

COMMENT ON COLUMN pms.owner_profiles.review_note IS
  'Owner-visible note from Admin (reject / need more documents)';

-- Manual KYC review case (vendor integration later). Store masked values only.
CREATE TABLE IF NOT EXISTS pms.owner_kyc (
  user_id UUID PRIMARY KEY REFERENCES pms.users (id) ON DELETE CASCADE,
  aadhaar_last4 TEXT,
  pan_last4 TEXT,
  bank_account_last4 TEXT,
  ifsc TEXT,
  aadhaar_status TEXT NOT NULL DEFAULT 'not_submitted',
  pan_status TEXT NOT NULL DEFAULT 'not_submitted',
  face_status TEXT NOT NULL DEFAULT 'not_submitted',
  bank_status TEXT NOT NULL DEFAULT 'not_submitted',
  overall_status TEXT NOT NULL DEFAULT 'not_submitted',
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES pms.users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT owner_kyc_aadhaar_status_check CHECK (
    aadhaar_status IN ('not_submitted', 'pending', 'verified', 'rejected', 'need_more_documents')
  ),
  CONSTRAINT owner_kyc_pan_status_check CHECK (
    pan_status IN ('not_submitted', 'pending', 'verified', 'rejected', 'need_more_documents')
  ),
  CONSTRAINT owner_kyc_face_status_check CHECK (
    face_status IN ('not_submitted', 'pending', 'verified', 'rejected', 'need_more_documents')
  ),
  CONSTRAINT owner_kyc_bank_status_check CHECK (
    bank_status IN ('not_submitted', 'pending', 'verified', 'rejected', 'need_more_documents')
  ),
  CONSTRAINT owner_kyc_overall_status_check CHECK (
    overall_status IN ('not_submitted', 'pending', 'verified', 'rejected', 'need_more_documents')
  )
);

CREATE INDEX IF NOT EXISTS owner_kyc_overall_status_idx
  ON pms.owner_kyc (overall_status);

COMMENT ON TABLE pms.owner_kyc IS
  'Owner KYC review case; masked identifiers only; vendor webhooks later';

CREATE TABLE IF NOT EXISTS pms.admin_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES pms.users (id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_audit_events_created_idx
  ON pms.admin_audit_events (created_at DESC);

CREATE INDEX IF NOT EXISTS admin_audit_events_entity_idx
  ON pms.admin_audit_events (entity_type, entity_id);

COMMENT ON TABLE pms.admin_audit_events IS
  'Append-only Admin decision / view audit log';
