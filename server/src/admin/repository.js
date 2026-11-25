const { withDb } = require('../database');
const { toPublicLocation } = require('../parking/repository');

/* ─── Audit ─────────────────────────────────────────────────────────────── */

async function insertAudit({ adminUserId, action, entityType, entityId, meta }) {
  return withDb(async (pool) => {
    await pool.query(
      `INSERT INTO pms.admin_audit_events
         (admin_user_id, action, entity_type, entity_id, meta)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        adminUserId,
        action,
        entityType,
        entityId || null,
        JSON.stringify(meta || {}),
      ],
    );
  });
}

/* ─── Parking locations ─────────────────────────────────────────────────── */

async function listLocations(statusFilter) {
  return withDb(async (pool) => {
    const params = [];
    let where = '';
    if (statusFilter) {
      params.push(statusFilter);
      where = 'WHERE pl.status = $1';
    }
    const result = await pool.query(
      `SELECT pl.*,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name,
              u.status AS owner_account_status
       FROM pms.parking_locations pl
       JOIN pms.users u ON u.id = pl.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = pl.owner_user_id
       ${where}
       ORDER BY pl.updated_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  });
}

async function findById(id) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT pl.*,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name,
              u.status AS owner_account_status
       FROM pms.parking_locations pl
       JOIN pms.users u ON u.id = pl.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = pl.owner_user_id
       WHERE pl.id = $1`,
      [id],
    );
    return result.rows[0] || null;
  });
}

async function approve(id, adminUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'active',
         review_note = NULL,
         reviewed_at = NOW(),
         reviewed_by = $2,
         updated_at = NOW()
       WHERE id = $1 AND status = 'under_review'
       RETURNING *`,
      [id, adminUserId],
    );
    return result.rows[0] || null;
  });
}

async function reject(id, adminUserId, reason) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'rejected',
         review_note = $3,
         reviewed_at = NOW(),
         reviewed_by = $2,
         updated_at = NOW()
       WHERE id = $1 AND status IN ('under_review', 'need_more_documents')
       RETURNING *`,
      [id, adminUserId, reason],
    );
    return result.rows[0] || null;
  });
}

async function requestMoreDocs(id, adminUserId, reason) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'need_more_documents',
         review_note = $3,
         reviewed_at = NOW(),
         reviewed_by = $2,
         updated_at = NOW()
       WHERE id = $1 AND status = 'under_review'
       RETURNING *`,
      [id, adminUserId, reason],
    );
    return result.rows[0] || null;
  });
}

async function suspendLocation(id, adminUserId, reason) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'suspended',
         suspension_reason = $3,
         suspended_at = NOW(),
         suspended_by = $2,
         updated_at = NOW()
       WHERE id = $1 AND status = 'active'
       RETURNING *`,
      [id, adminUserId, reason],
    );
    return result.rows[0] || null;
  });
}

async function restoreLocation(id, adminUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'active',
         suspension_reason = NULL,
         suspended_at = NULL,
         suspended_by = NULL,
         reviewed_at = NOW(),
         reviewed_by = $2,
         updated_at = NOW()
       WHERE id = $1 AND status = 'suspended'
       RETURNING *`,
      [id, adminUserId],
    );
    return result.rows[0] || null;
  });
}

function toAdminLocation(row) {
  if (!row) {
    return null;
  }
  const base = toPublicLocation(row);
  return {
    ...base,
    ownerUserId: row.owner_user_id,
    ownerPhone: row.owner_phone || null,
    ownerDisplayName: row.owner_display_name || null,
    ownerAccountStatus: row.owner_account_status || null,
    suspensionReason: row.suspension_reason || null,
    suspendedAt: row.suspended_at || null,
    suspendedBy: row.suspended_by || null,
  };
}

/* ─── Owner applications ────────────────────────────────────────────────── */

async function listApplications(statusFilter) {
  return withDb(async (pool) => {
    const params = [];
    let where = '';
    if (statusFilter) {
      params.push(statusFilter);
      where = 'WHERE p.profile_status = $1';
    } else {
      where = `WHERE p.profile_status IN (
        'under_review', 'need_more_documents', 'verified', 'rejected', 'suspended'
      )`;
    }
    const result = await pool.query(
      `SELECT p.*,
              u.phone AS phone,
              u.display_name AS display_name,
              u.status AS account_status,
              u.role AS role
       FROM pms.owner_profiles p
       JOIN pms.users u ON u.id = p.user_id
       ${where}
       ORDER BY p.updated_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  });
}

async function findApplication(userId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT p.*,
              u.phone AS phone,
              u.display_name AS display_name,
              u.status AS account_status,
              u.role AS role
       FROM pms.owner_profiles p
       JOIN pms.users u ON u.id = p.user_id
       WHERE p.user_id = $1`,
      [userId],
    );
    return result.rows[0] || null;
  });
}

async function setApplicationStatus(userId, adminUserId, status, reviewNote) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.owner_profiles SET
         profile_status = $2,
         review_note = $3,
         reviewed_at = NOW(),
         reviewed_by = $4,
         updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, status, reviewNote, adminUserId],
    );
    return result.rows[0] || null;
  });
}

function toAdminApplication(row) {
  if (!row) {
    return null;
  }
  return {
    userId: row.user_id,
    phone: row.phone || null,
    displayName: row.display_name || row.full_name || null,
    accountStatus: row.account_status || null,
    role: row.role || null,
    fullName: row.full_name,
    email: row.email,
    businessName: row.business_name,
    businessType: row.business_type,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    profileStatus: row.profile_status,
    reviewNote: row.review_note || null,
    reviewedAt: row.reviewed_at || null,
    reviewedBy: row.reviewed_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* ─── KYC ───────────────────────────────────────────────────────────────── */

async function ensureKyc(userId) {
  return withDb(async (pool) => {
    await pool.query(
      `INSERT INTO pms.owner_kyc (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId],
    );
    const result = await pool.query(
      `SELECT k.*,
              u.phone AS phone,
              u.display_name AS display_name,
              p.full_name AS full_name,
              p.email AS profile_email
       FROM pms.owner_kyc k
       JOIN pms.users u ON u.id = k.user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = k.user_id
       WHERE k.user_id = $1`,
      [userId],
    );
    return result.rows[0] || null;
  });
}

async function listKycCases(statusFilter) {
  return withDb(async (pool) => {
    const params = [];
    let where = '';
    if (statusFilter) {
      params.push(statusFilter);
      where = 'WHERE k.overall_status = $1';
    } else {
      where = `WHERE k.overall_status IN (
        'pending', 'verified', 'rejected', 'need_more_documents'
      )`;
    }
    const result = await pool.query(
      `SELECT k.*,
              u.phone AS phone,
              u.display_name AS display_name,
              p.full_name AS full_name,
              p.email AS profile_email
       FROM pms.owner_kyc k
       JOIN pms.users u ON u.id = k.user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = k.user_id
       ${where}
       ORDER BY k.updated_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  });
}

async function findKyc(userId) {
  return ensureKyc(userId);
}

async function updateKycDecision(userId, adminUserId, fields) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.owner_kyc SET
         aadhaar_status = COALESCE($2, aadhaar_status),
         pan_status = COALESCE($3, pan_status),
         face_status = COALESCE($4, face_status),
         bank_status = COALESCE($5, bank_status),
         overall_status = $6,
         review_note = $7,
         reviewed_at = NOW(),
         reviewed_by = $8,
         updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [
        userId,
        fields.aadhaarStatus || null,
        fields.panStatus || null,
        fields.faceStatus || null,
        fields.bankStatus || null,
        fields.overallStatus,
        fields.reviewNote,
        adminUserId,
      ],
    );
    return result.rows[0] || null;
  });
}

function toAdminKyc(row) {
  if (!row) {
    return null;
  }
  return {
    userId: row.user_id,
    phone: row.phone || null,
    displayName: row.display_name || row.full_name || null,
    profileEmail: row.profile_email || null,
    aadhaarLast4: row.aadhaar_last4 || null,
    panLast4: row.pan_last4 || null,
    bankAccountLast4: row.bank_account_last4 || null,
    ifsc: row.ifsc || null,
    aadhaarStatus: row.aadhaar_status,
    panStatus: row.pan_status,
    faceStatus: row.face_status,
    bankStatus: row.bank_status,
    overallStatus: row.overall_status,
    reviewNote: row.review_note || null,
    reviewedAt: row.reviewed_at || null,
    reviewedBy: row.reviewed_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* ─── Account suspend ───────────────────────────────────────────────────── */

async function setUserStatus(userId, status) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.users SET
         status = $2,
         updated_at = NOW()
       WHERE id = $1 AND role = 'owner'
       RETURNING id, phone, email, display_name, role, status, created_at`,
      [userId, status],
    );
    return result.rows[0] || null;
  });
}

async function findOwnerUser(userId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT id, phone, email, display_name, role, status, created_at
       FROM pms.users
       WHERE id = $1`,
      [userId],
    );
    return result.rows[0] || null;
  });
}

module.exports = {
  insertAudit,
  listLocations,
  findById,
  approve,
  reject,
  requestMoreDocs,
  suspendLocation,
  restoreLocation,
  toAdminLocation,
  listApplications,
  findApplication,
  setApplicationStatus,
  toAdminApplication,
  ensureKyc,
  listKycCases,
  findKyc,
  updateKycDecision,
  toAdminKyc,
  setUserStatus,
  findOwnerUser,
};
