/**
 * Wipe operational data; keep login accounts (pms.users + owner_profiles).
 * Usage: node scripts/wipe-keep-users.js
 */
require('dotenv').config();
const { Client } = require('pg');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const c = new Client({ connectionString: databaseUrl });
  await c.connect();

  try {
    const beforeUsers = await c.query(
      `SELECT id, phone, email, role, display_name
       FROM pms.users
       ORDER BY role, created_at`,
    );
    console.log('Users kept:');
    for (const u of beforeUsers.rows) {
      console.log(
        `  - ${u.role}  phone=${u.phone || '—'}  email=${u.email || '—'}  ${u.display_name || ''}`,
      );
    }

    await c.query('BEGIN');

    // Child → parent order (respect FKs).
    await c.query('DELETE FROM pms.disputes');
    await c.query('DELETE FROM pms.bookings');
    await c.query('DELETE FROM pms.parking_locations');
    await c.query('DELETE FROM pms.owner_kyc');
    await c.query('DELETE FROM pms.admin_audit_events');
    await c.query('DELETE FROM pms.sessions');
    await c.query('DELETE FROM pms.otp_challenges');

    await c.query('COMMIT');

    const counts = await c.query(`
      SELECT 'users' AS t, COUNT(*)::int AS n FROM pms.users
      UNION ALL SELECT 'owner_profiles', COUNT(*)::int FROM pms.owner_profiles
      UNION ALL SELECT 'parking_locations', COUNT(*)::int FROM pms.parking_locations
      UNION ALL SELECT 'bookings', COUNT(*)::int FROM pms.bookings
      UNION ALL SELECT 'disputes', COUNT(*)::int FROM pms.disputes
      UNION ALL SELECT 'owner_kyc', COUNT(*)::int FROM pms.owner_kyc
      UNION ALL SELECT 'admin_audit_events', COUNT(*)::int FROM pms.admin_audit_events
      UNION ALL SELECT 'sessions', COUNT(*)::int FROM pms.sessions
      UNION ALL SELECT 'otp_challenges', COUNT(*)::int FROM pms.otp_challenges
      ORDER BY 1
    `);
    console.log('Counts after wipe:');
    for (const row of counts.rows) {
      console.log(`  ${row.t}: ${row.n}`);
    }
    console.log('Done. Login users preserved.');
  } catch (err) {
    try {
      await c.query('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  } finally {
    await c.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
