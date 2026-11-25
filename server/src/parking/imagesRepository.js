const { withDb } = require('../database');

const MAX_IMAGES_PER_LOCATION = 8;

function toPublicImage(row) {
  if (!row) return null;
  return {
    id: row.id,
    parkingLocationId: row.parking_location_id,
    storagePath: row.storage_path,
    publicUrl: row.public_url,
    sortOrder: row.sort_order,
    isCover: Boolean(row.is_cover),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listByLocation(parkingLocationId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT *
       FROM pms.parking_location_images
       WHERE parking_location_id = $1
       ORDER BY is_cover DESC, sort_order ASC, created_at ASC`,
      [parkingLocationId],
    );
    return result.rows;
  });
}

async function listByLocations(locationIds) {
  if (!locationIds || locationIds.length === 0) {
    return [];
  }
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT *
       FROM pms.parking_location_images
       WHERE parking_location_id = ANY($1::uuid[])
       ORDER BY parking_location_id, is_cover DESC, sort_order ASC, created_at ASC`,
      [locationIds],
    );
    return result.rows;
  });
}

async function countByLocation(parkingLocationId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM pms.parking_location_images
       WHERE parking_location_id = $1`,
      [parkingLocationId],
    );
    return result.rows[0]?.count || 0;
  });
}

async function findByIdForOwner(imageId, ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `SELECT *
       FROM pms.parking_location_images
       WHERE id = $1 AND owner_user_id = $2`,
      [imageId, ownerUserId],
    );
    return result.rows[0] || null;
  });
}

async function insertImage({
  parkingLocationId,
  ownerUserId,
  storagePath,
  publicUrl,
  sortOrder,
  isCover,
}) {
  return withDb(async (pool) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (isCover) {
        await client.query(
          `UPDATE pms.parking_location_images
           SET is_cover = FALSE, updated_at = NOW()
           WHERE parking_location_id = $1`,
          [parkingLocationId],
        );
      }
      const result = await client.query(
        `INSERT INTO pms.parking_location_images (
           parking_location_id, owner_user_id, storage_path, public_url,
           sort_order, is_cover
         ) VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          parkingLocationId,
          ownerUserId,
          storagePath,
          publicUrl,
          sortOrder,
          Boolean(isCover),
        ],
      );
      await client.query('COMMIT');
      return result.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });
}

async function setCover(imageId, parkingLocationId, ownerUserId) {
  return withDb(async (pool) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `UPDATE pms.parking_location_images
         SET is_cover = FALSE, updated_at = NOW()
         WHERE parking_location_id = $1 AND owner_user_id = $2`,
        [parkingLocationId, ownerUserId],
      );
      const result = await client.query(
        `UPDATE pms.parking_location_images
         SET is_cover = TRUE, updated_at = NOW()
         WHERE id = $1
           AND parking_location_id = $2
           AND owner_user_id = $3
         RETURNING *`,
        [imageId, parkingLocationId, ownerUserId],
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

async function deleteImage(imageId, ownerUserId) {
  return withDb(async (pool) => {
    const result = await pool.query(
      `DELETE FROM pms.parking_location_images
       WHERE id = $1 AND owner_user_id = $2
       RETURNING *`,
      [imageId, ownerUserId],
    );
    return result.rows[0] || null;
  });
}

module.exports = {
  MAX_IMAGES_PER_LOCATION,
  toPublicImage,
  listByLocation,
  listByLocations,
  countByLocation,
  findByIdForOwner,
  insertImage,
  setCover,
  deleteImage,
};
