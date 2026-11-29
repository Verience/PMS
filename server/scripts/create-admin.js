/**
 * Create (or report) an Admin user with email + password.
 *
 * Usage (from Main/PMS/server):
 *   node scripts/create-admin.js admin@parkar.local 'YourSecurePass1'
 *
 * Requires DATABASE_URL and SQL through 007 applied.
 */
require('dotenv').config();

const { initDatabase, closeDatabase } = require('../src/database');
const { hashPassword } = require('../src/auth/password');
const repo = require('../src/auth/repository');

async function main() {
  const email = String(process.argv[2] || '')
    .trim()
    .toLowerCase();
  const password = String(process.argv[3] || '');

  if (!email || !password) {
    console.error(
      'Usage: node scripts/create-admin.js <email> <password>',
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Invalid email.');
    process.exit(1);
  }

  await initDatabase();

  const existing = await repo.findUserByEmail(email);
  if (existing) {
    console.error(`User already exists for ${email} (role=${existing.role}).`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const user = await repo.createAdminUser({
    email,
    passwordHash,
    displayName: 'PARKAR Admin',
  });

  console.log('Admin created:', {
    id: user.id,
    email: user.email,
    role: user.role,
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
