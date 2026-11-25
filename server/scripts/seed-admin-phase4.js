/**
 * Seed sample bookings + a dispute for Admin Phase 4 testing.
 *
 * Usage: node scripts/seed-admin-phase4.js
 * Prefer running seed:admin-phase2 first so Seed Lot A exists.
 */
require('dotenv').config();

const { initDatabase, closeDatabase, getPool } = require('../src/database');

async function main() {
  await initDatabase();
  const pool = getPool();

  const loc = (
    await pool.query(
      `SELECT id, owner_user_id FROM pms.parking_locations
       WHERE name = 'Seed Lot A'
       ORDER BY created_at DESC
       LIMIT 1`,
    )
  ).rows[0];

  if (!loc) {
    throw new Error(
      'Seed Lot A not found. Run: npm run seed:admin-phase2 first.',
    );
  }

  // Clear prior phase-4 seed bookings for this location (by driver phone prefix)
  await pool.query(
    `DELETE FROM pms.disputes
     WHERE booking_id IN (
       SELECT id FROM pms.bookings
       WHERE parking_location_id = $1 AND driver_phone LIKE '+918888%'
     )`,
    [loc.id],
  );
  await pool.query(
    `DELETE FROM pms.bookings
     WHERE parking_location_id = $1 AND driver_phone LIKE '+918888%'`,
    [loc.id],
  );

  const inserts = [
    {
      phone: '+918888000001',
      name: 'Driver One',
      vehicle: 'KA01AB1001',
      status: 'pending',
      decision: null,
      checkedIn: null,
      hoursAgoStart: 1,
    },
    {
      phone: '+918888000002',
      name: 'Driver Two',
      vehicle: 'KA01AB1002',
      status: 'confirmed',
      decision: 'accepted',
      checkedIn: null,
      hoursAgoStart: -2,
    },
    {
      phone: '+918888000003',
      name: 'Driver Three',
      vehicle: 'KA01AB1003',
      status: 'rejected',
      decision: 'rejected',
      checkedIn: null,
      hoursAgoStart: 3,
    },
    {
      phone: '+918888000004',
      name: 'Driver Stuck',
      vehicle: 'KA01AB1004',
      status: 'checked_in',
      decision: 'accepted',
      checkedIn: true,
      hoursAgoStart: 5,
      stuckHours: 5,
    },
    {
      phone: '+918888000005',
      name: 'Driver Done',
      vehicle: 'KA01AB1005',
      status: 'completed',
      decision: 'accepted',
      checkedIn: true,
      hoursAgoStart: 24,
    },
  ];

  const bookingIds = [];

  for (const row of inserts) {
    const starts = new Date(Date.now() - row.hoursAgoStart * 3600 * 1000);
    const ends = new Date(starts.getTime() + 2 * 3600 * 1000);
    const checkedInAt = row.checkedIn
      ? new Date(
          Date.now() - (row.stuckHours || 1) * 3600 * 1000,
        ).toISOString()
      : null;
    const checkedOutAt =
      row.status === 'completed'
        ? new Date(Date.now() - 20 * 3600 * 1000).toISOString()
        : null;

    const inserted = (
      await pool.query(
        `INSERT INTO pms.bookings (
           parking_location_id, owner_user_id, driver_phone, driver_name,
           vehicle_number, status, owner_decision, starts_at, ends_at,
           checked_in_at, checked_out_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
         ) RETURNING id`,
        [
          loc.id,
          loc.owner_user_id,
          row.phone,
          row.name,
          row.vehicle,
          row.status,
          row.decision,
          starts.toISOString(),
          ends.toISOString(),
          checkedInAt,
          checkedOutAt,
        ],
      )
    ).rows[0];
    bookingIds.push({ id: inserted.id, status: row.status, name: row.name });
  }

  const stuck = bookingIds.find((b) => b.name === 'Driver Stuck');
  const completed = bookingIds.find((b) => b.name === 'Driver Done');

  let disputeId = null;
  if (completed) {
    const d = (
      await pool.query(
        `INSERT INTO pms.disputes (
           booking_id, opened_by_role, reason, evidence_note, settlement_hold
         ) VALUES ($1, 'admin', 'Driver claims overcharge on exit',
                   'Checkout photo ref: seed-proof-001', true)
         RETURNING id`,
        [completed.id],
      )
    ).rows[0];
    disputeId = d.id;
  }

  console.log('Seeded Phase 4 fixtures:', {
    location: 'Seed Lot A',
    bookings: bookingIds.length,
    stuckBookingId: stuck?.id || null,
    openDisputeId: disputeId,
  });
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    try {
      await closeDatabase();
    } catch {
      // ignore
    }
  });
