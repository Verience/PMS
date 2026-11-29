/**
 * Seed sample owner application + pending KYC for Admin Phase 2/3 testing.
 *
 * Usage (from Main/PMS/server):
 *   node scripts/seed-admin-phase2.js
 */
require('dotenv').config();

const { initDatabase, closeDatabase, getPool } = require('../src/database');

async function main() {
  await initDatabase();
  const pool = getPool();

  const phone = '+919999000001';
  let user = (
    await pool.query(`SELECT id FROM pms.users WHERE phone = $1`, [phone])
  ).rows[0];

  if (!user) {
    user = (
      await pool.query(
        `INSERT INTO pms.users (phone, role, status, display_name)
         VALUES ($1, 'owner', 'active', 'Seed Owner')
         RETURNING id`,
        [phone],
      )
    ).rows[0];
  }

  await pool.query(
    `INSERT INTO pms.owner_profiles (
       user_id, full_name, email, business_name, business_type,
       address_line1, city, state, pincode, profile_status
     ) VALUES ($1, 'Seed Owner', 'seed.owner@example.com', 'Seed Parking Co',
               'individual', '12 Test Street', 'Bengaluru', 'KA', '560001',
               'under_review')
     ON CONFLICT (user_id) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       email = EXCLUDED.email,
       business_name = EXCLUDED.business_name,
       business_type = EXCLUDED.business_type,
       address_line1 = EXCLUDED.address_line1,
       city = EXCLUDED.city,
       state = EXCLUDED.state,
       pincode = EXCLUDED.pincode,
       profile_status = 'under_review',
       updated_at = NOW()`,
    [user.id],
  );

  await pool.query(
    `INSERT INTO pms.owner_kyc (
       user_id, aadhaar_last4, pan_last4, bank_account_last4, ifsc,
       aadhaar_status, pan_status, face_status, bank_status, overall_status
     ) VALUES ($1, '4321', 'AB12', '9988', 'HDFC0001234',
               'pending', 'pending', 'pending', 'pending', 'pending')
     ON CONFLICT (user_id) DO UPDATE SET
       aadhaar_last4 = EXCLUDED.aadhaar_last4,
       pan_last4 = EXCLUDED.pan_last4,
       bank_account_last4 = EXCLUDED.bank_account_last4,
       ifsc = EXCLUDED.ifsc,
       aadhaar_status = 'pending',
       pan_status = 'pending',
       face_status = 'pending',
       bank_status = 'pending',
       overall_status = 'pending',
       updated_at = NOW()`,
    [user.id],
  );

  const loc = (
    await pool.query(
      `SELECT id FROM pms.parking_locations
       WHERE owner_user_id = $1 AND name = 'Seed Lot A'
       LIMIT 1`,
      [user.id],
    )
  ).rows[0];

  if (!loc) {
    await pool.query(
      `INSERT INTO pms.parking_locations (
         owner_user_id, name, location_type, address_line1, capacity,
         covered, vehicle_types, price_hourly, status, onboarding_step
       ) VALUES (
         $1, 'Seed Lot A', 'commercial', '12 Test Street', 10,
         true, ARRAY['car','bike'], 40, 'under_review', 5
       )`,
      [user.id],
    );
  } else {
    await pool.query(
      `UPDATE pms.parking_locations SET
         status = 'under_review',
         review_note = NULL,
         suspension_reason = NULL,
         suspended_at = NULL,
         suspended_by = NULL,
         updated_at = NOW()
       WHERE id = $1`,
      [loc.id],
    );
  }

  console.log('Seeded Phase 2/3 fixtures:', {
    ownerPhone: phone,
    userId: user.id,
    notes: [
      'Owner application under_review',
      'KYC overall pending (masked last4 only)',
      'Parking Seed Lot A under_review',
    ],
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
