const { withDb } = require('../database');

const OWNER_LOCATION_FROM = `
  FROM pms.parking_locations pl
  LEFT JOIN (
    SELECT parking_location_id, COUNT(*)::int AS occupied_spots
    FROM pms.bookings
    WHERE status IN ('confirmed', 'checked_in')
    GROUP BY parking_location_id
  ) occ ON occ.parking_location_id = pl.id
`;

async function listByOwner(ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT pl.*, COALESCE(occ.occupied_spots, 0)::int AS occupied_spots
       ${OWNER_LOCATION_FROM}
       WHERE pl.owner_user_id = $1
       ORDER BY pl.updated_at DESC`,
      [ownerUserId],
    );
    return result.rows;
  });
}

async function findByIdForOwner(id, ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT pl.*, COALESCE(occ.occupied_spots, 0)::int AS occupied_spots
       ${OWNER_LOCATION_FROM}
       WHERE pl.id = $1 AND pl.owner_user_id = $2`,
      [id, ownerUserId],
    );
    return result.rows[0] || null;
  });
}

async function createDraft(ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `INSERT INTO pms.parking_locations (owner_user_id, status, onboarding_step)
       VALUES ($1, 'draft', 0)
       RETURNING *`,
      [ownerUserId],
    );
    return result.rows[0];
  });
}

async function updateDraft(id, ownerUserId, fields) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         name = $3,
         location_type = $4,
         address_line1 = $5,
         landmark = $6,
         latitude = $7,
         longitude = $8,
         capacity = $9,
         covered = $10,
         vehicle_types = $11,
         price_hourly = $12,
         price_daily = $13,
         open_time = $14,
         close_time = $15,
         onboarding_step = $16,
         updated_at = NOW()
       WHERE id = $1
         AND owner_user_id = $2
         AND status IN ('draft', 'need_more_documents', 'rejected')
       RETURNING *`,
      [
        id,
        ownerUserId,
        fields.name,
        fields.locationType,
        fields.addressLine1,
        fields.landmark,
        fields.latitude,
        fields.longitude,
        fields.capacity,
        fields.covered,
        fields.vehicleTypes,
        fields.priceHourly,
        fields.priceDaily,
        fields.openTime,
        fields.closeTime,
        fields.onboardingStep,
      ],
    );
    return result.rows[0] || null;
  });
}

async function submitForReview(id, ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'under_review',
         onboarding_step = 5,
         review_note = NULL,
         updated_at = NOW()
       WHERE id = $1
         AND owner_user_id = $2
         AND status IN ('draft', 'need_more_documents', 'rejected')
       RETURNING *`,
      [id, ownerUserId],
    );
    return result.rows[0] || null;
  });
}

async function updateOperations(id, ownerUserId, fields) {
  return withDb(async (pool) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const held = await client.query(
        `SELECT COUNT(*)::int AS count
         FROM pms.bookings
         WHERE parking_location_id = $1
           AND status IN ('confirmed', 'checked_in')`,
        [id],
      );
      const occupied = held.rows[0]?.count || 0;
      if (occupied + fields.blockedSpots + fields.maintenanceSpots > fields.capacity) {
        const error = new Error('CAPACITY');
        error.code = 'CAPACITY';
        error.occupied = occupied;
        throw error;
      }

      const result = await client.query(
        `UPDATE pms.parking_locations SET
           capacity = $3,
           covered = $4,
           vehicle_types = $5,
           price_hourly = $6,
           price_daily = $7,
           open_time = $8,
           close_time = $9,
           bookings_paused = $10,
           blocked_spots = $11,
           maintenance_spots = $12,
           updated_at = NOW()
         WHERE id = $1
           AND owner_user_id = $2
           AND status IN ('active', 'approved')
         RETURNING *`,
        [
          id,
          ownerUserId,
          fields.capacity,
          fields.covered,
          fields.vehicleTypes,
          fields.priceHourly,
          fields.priceDaily,
          fields.openTime,
          fields.closeTime,
          fields.bookingsPaused,
          fields.blockedSpots,
          fields.maintenanceSpots,
        ],
      );
      await client.query('COMMIT');
      return result.rows[0] || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });
}

async function countBookingsForLocation(id) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM pms.bookings
       WHERE parking_location_id = $1`,
      [id],
    );
    return result.rows[0]?.count || 0;
  });
}

async function deleteForOwner(id, ownerUserId, allowedStatuses) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `DELETE FROM pms.parking_locations
       WHERE id = $1
         AND owner_user_id = $2
         AND status = ANY($3::text[])
       RETURNING id, status`,
      [id, ownerUserId, allowedStatuses],
    );
    return result.rows[0] || null;
  });
}

function availableSpots(row) {
  if (
    row.occupied_spots === undefined ||
    row.occupied_spots === null ||
    row.capacity === undefined ||
    row.capacity === null
  ) {
    return null;
  }
  if (row.bookings_paused) {
    return 0;
  }
  const raw =
    Number(row.capacity) -
    Number(row.occupied_spots) -
    Number(row.blocked_spots || 0) -
    Number(row.maintenance_spots || 0);
  return Math.max(0, raw);
}

function toPublicLocation(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    locationType: row.location_type,
    addressLine1: row.address_line1,
    landmark: row.landmark,
    latitude: row.latitude !== null && row.latitude !== undefined
      ? Number(row.latitude)
      : null,
    longitude: row.longitude !== null && row.longitude !== undefined
      ? Number(row.longitude)
      : null,
    capacity: row.capacity,
    covered: row.covered,
    vehicleTypes: Array.isArray(row.vehicle_types) ? row.vehicle_types : [],
    priceHourly: row.price_hourly !== null && row.price_hourly !== undefined
      ? Number(row.price_hourly)
      : null,
    priceDaily: row.price_daily !== null && row.price_daily !== undefined
      ? Number(row.price_daily)
      : null,
    openTime: row.open_time,
    closeTime: row.close_time,
    bookingsPaused: Boolean(row.bookings_paused),
    blockedSpots: Number(row.blocked_spots || 0),
    maintenanceSpots: Number(row.maintenance_spots || 0),
    occupiedSpots:
      row.occupied_spots === undefined || row.occupied_spots === null
        ? null
        : Number(row.occupied_spots),
    availableSpots: availableSpots(row),
    status: row.status,
    onboardingStep: row.onboarding_step,
    reviewNote: row.review_note || null,
    reviewedAt: row.reviewed_at || null,
    reviewedBy: row.reviewed_by || null,
    suspensionReason: row.suspension_reason || null,
    suspendedAt: row.suspended_at || null,
    suspendedBy: row.suspended_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  listByOwner,
  findByIdForOwner,
  createDraft,
  updateDraft,
  updateOperations,
  submitForReview,
  countBookingsForLocation,
  deleteForOwner,
  toPublicLocation,
};
