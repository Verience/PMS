const { withDb } = require('../database');

async function listBookings({ status, stuckOnly }) {
  return withDb(async (pool) => {
    const params = [];
    const clauses = [];

    if (status) {
      params.push(status);
      clauses.push(`b.status = $${params.length}`);
    }

    if (stuckOnly) {
      clauses.push(
        `b.status = 'checked_in' AND b.checked_in_at IS NOT NULL AND b.checked_in_at < NOW() - INTERVAL '2 hours'`,
      );
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT b.*,
              pl.name AS location_name,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name
       FROM pms.bookings b
       JOIN pms.parking_locations pl ON pl.id = b.parking_location_id
       JOIN pms.users u ON u.id = b.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = b.owner_user_id
       ${where}
       ORDER BY b.updated_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  });
}

async function findBooking(id) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT b.*,
              pl.name AS location_name,
              pl.address_line1 AS location_address,
              u.phone AS owner_phone,
              COALESCE(
                NULLIF(TRIM(u.display_name), ''),
                NULLIF(TRIM(p.full_name), '')
              ) AS owner_display_name
       FROM pms.bookings b
       JOIN pms.parking_locations pl ON pl.id = b.parking_location_id
       JOIN pms.users u ON u.id = b.owner_user_id
       LEFT JOIN pms.owner_profiles p ON p.user_id = b.owner_user_id
       WHERE b.id = $1`,
      [id],
    );
    return result.rows[0] || null;
  });
}

async function manualClose(id, adminUserId, reason, proofRef) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.bookings SET
         status = 'closed_manual',
         checked_out_at = COALESCE(checked_out_at, NOW()),
         closed_at = NOW(),
         closed_by = $2,
         close_reason = $3,
         close_proof_ref = $4,
         updated_at = NOW()
       WHERE id = $1 AND status = 'checked_in'
       RETURNING *`,
      [id, adminUserId, reason, proofRef],
    );
    return result.rows[0] || null;
  });
}

async function getStats() {
  return withDb(async (pool) => {
    const byStatus = await pool.query(
      `SELECT status, COUNT(*)::int AS count
       FROM pms.bookings
       GROUP BY status`,
    );

    const decisions = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE owner_decision = 'accepted')::int AS accepted,
         COUNT(*) FILTER (WHERE owner_decision = 'rejected')::int AS rejected
       FROM pms.bookings
       WHERE owner_decision IS NOT NULL`,
    );

    const stuck = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM pms.bookings
       WHERE status = 'checked_in'
         AND checked_in_at IS NOT NULL
         AND checked_in_at < NOW() - INTERVAL '2 hours'`,
    );

    const total = await pool.query(
      `SELECT COUNT(*)::int AS count FROM pms.bookings`,
    );

    const accepted = decisions.rows[0]?.accepted || 0;
    const rejected = decisions.rows[0]?.rejected || 0;
    const decided = accepted + rejected;

    return {
      total: total.rows[0]?.count || 0,
      byStatus: Object.fromEntries(
        byStatus.rows.map((r) => [r.status, r.count]),
      ),
      ownerAccepted: accepted,
      ownerRejected: rejected,
      acceptanceRate: decided === 0 ? null : accepted / decided,
      stuckCheckedIn: stuck.rows[0]?.count || 0,
    };
  });
}

function toAdminBooking(row) {
  if (!row) return null;
  return {
    id: row.id,
    parkingLocationId: row.parking_location_id,
    locationName: row.location_name || null,
    locationAddress: row.location_address || null,
    ownerUserId: row.owner_user_id,
    ownerPhone: row.owner_phone || null,
    ownerDisplayName: row.owner_display_name || null,
    driverPhone: row.driver_phone || null,
    driverName: row.driver_name || null,
    vehicleNumber: row.vehicle_number || null,
    status: row.status,
    ownerDecision: row.owner_decision || null,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    closedAt: row.closed_at,
    closedBy: row.closed_by,
    closeReason: row.close_reason || null,
    closeProofRef: row.close_proof_ref || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  listBookings,
  findBooking,
  manualClose,
  getStats,
  toAdminBooking,
};
