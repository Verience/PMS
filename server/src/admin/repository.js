const { withDb } = require('../auth/db');
const { toPublicLocation } = require('../parking/repository');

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
              u.display_name AS owner_display_name
       FROM pms.parking_locations pl
       JOIN pms.users u ON u.id = pl.owner_user_id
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
              u.display_name AS owner_display_name
       FROM pms.parking_locations pl
       JOIN pms.users u ON u.id = pl.owner_user_id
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
       WHERE id = $1 AND status = 'under_review'
       RETURNING *`,
      [id, adminUserId, reason],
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
  };
}

module.exports = {
  listLocations,
  findById,
  approve,
  reject,
  toAdminLocation,
};
