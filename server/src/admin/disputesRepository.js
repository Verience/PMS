const { withDb } = require('../database');

async function listDisputes(statusFilter) {
  return withDb(async (pool) => {
    const params = [];
    let where = '';
    if (statusFilter) {
      params.push(statusFilter);
      where = 'WHERE d.status = $1';
    }
    const result = await pool.query(
      `SELECT d.*,
              b.status AS booking_status,
              b.driver_name AS driver_name,
              b.driver_phone AS driver_phone,
              b.vehicle_number AS vehicle_number,
              pl.name AS location_name,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name
       FROM pms.disputes d
       JOIN pms.bookings b ON b.id = d.booking_id
       JOIN pms.parking_locations pl ON pl.id = b.parking_location_id
       JOIN pms.users u ON u.id = b.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = b.owner_user_id
       ${where}
       ORDER BY d.updated_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  });
}

async function findDispute(id) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT d.*,
              b.status AS booking_status,
              b.driver_name AS driver_name,
              b.driver_phone AS driver_phone,
              b.vehicle_number AS vehicle_number,
              b.starts_at AS booking_starts_at,
              b.ends_at AS booking_ends_at,
              pl.name AS location_name,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name
       FROM pms.disputes d
       JOIN pms.bookings b ON b.id = d.booking_id
       JOIN pms.parking_locations pl ON pl.id = b.parking_location_id
       JOIN pms.users u ON u.id = b.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = b.owner_user_id
       WHERE d.id = $1`,
      [id],
    );
    return result.rows[0] || null;
  });
}

async function createDispute({
  bookingId,
  openedByRole,
  reason,
  evidenceNote,
  settlementHold,
}) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `INSERT INTO pms.disputes (
         booking_id, opened_by_role, reason, evidence_note, settlement_hold
       ) VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        bookingId,
        openedByRole || 'admin',
        reason,
        evidenceNote || null,
        Boolean(settlementHold),
      ],
    );
    return result.rows[0];
  });
}

async function resolveDispute(id, adminUserId, outcome, resolutionNote) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.disputes SET
         status = 'resolved',
         outcome = $3,
         resolution_note = $4,
         resolved_by = $2,
         resolved_at = NOW(),
         updated_at = NOW()
       WHERE id = $1 AND status = 'open'
       RETURNING *`,
      [id, adminUserId, outcome, resolutionNote],
    );
    return result.rows[0] || null;
  });
}

async function setSettlementHold(id, hold) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.disputes SET
         settlement_hold = $2,
         updated_at = NOW()
       WHERE id = $1 AND status = 'open'
       RETURNING *`,
      [id, Boolean(hold)],
    );
    return result.rows[0] || null;
  });
}

function toAdminDispute(row) {
  if (!row) return null;
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingStatus: row.booking_status || null,
    locationName: row.location_name || null,
    ownerPhone: row.owner_phone || null,
    ownerDisplayName: row.owner_display_name || null,
    driverName: row.driver_name || null,
    driverPhone: row.driver_phone || null,
    vehicleNumber: row.vehicle_number || null,
    bookingStartsAt: row.booking_starts_at || null,
    bookingEndsAt: row.booking_ends_at || null,
    openedByRole: row.opened_by_role,
    status: row.status,
    reason: row.reason,
    evidenceNote: row.evidence_note || null,
    outcome: row.outcome || null,
    resolutionNote: row.resolution_note || null,
    settlementHold: Boolean(row.settlement_hold),
    resolvedBy: row.resolved_by || null,
    resolvedAt: row.resolved_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  listDisputes,
  findDispute,
  createDispute,
  resolveDispute,
  setSettlementHold,
  toAdminDispute,
};
