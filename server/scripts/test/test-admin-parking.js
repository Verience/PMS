/**
 * Admin parking approval smoke tests.
 * Requires Postgres + SQL through 006. Uses DEV_OTP_FIXED (default 000000).
 *
 * Run: node scripts/test/test-admin-parking.js
 */
require('dotenv').config();

process.env.NODE_ENV = process.env.NODE_ENV || 'development';
if (!process.env.DEV_OTP_FIXED) {
  process.env.DEV_OTP_FIXED = '000000';
}

const { createApp } = require('../../src/app');
const {
  initDatabase,
  closeDatabase,
  getDatabaseStatus,
  getPool,
} = require('../../src/database');

function extractSessionCookie(response) {
  const cookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
  const line = cookies.find((c) => c.startsWith('parkar_session='));
  if (!line) {
    return null;
  }
  return line.split(';')[0];
}

async function jsonFetch(base, path, { method = 'GET', body, cookie } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (cookie) {
    headers.Cookie = cookie;
  }

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();
  return { response, payload, cookie: extractSessionCookie(response) };
}

async function signIn(base, phone, code) {
  await jsonFetch(base, '/auth/request-otp', {
    method: 'POST',
    body: { phone },
  });
  const verified = await jsonFetch(base, '/auth/verify-otp', {
    method: 'POST',
    body: { phone, code },
  });
  return {
    cookie: verified.cookie,
    user: verified.payload?.data?.user,
  };
}

async function main() {
  await initDatabase();
  const status = getDatabaseStatus();
  if (!status.connected) {
    console.error('SKIP: database not connected');
    process.exit(0);
  }

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const code = process.env.DEV_OTP_FIXED;
  const ownerPhone = `+9197${String(Date.now()).slice(-8)}`;
  const adminPhone = `+9196${String(Date.now()).slice(-8)}`;

  let failed = 0;
  function assert(name, condition) {
    if (condition) {
      console.log(`PASS ${name}`);
    } else {
      console.error(`FAIL ${name}`);
      failed += 1;
    }
  }

  try {
    const owner = await signIn(base, ownerPhone, code);
    assert('owner signed in', Boolean(owner.cookie));

    const created = await jsonFetch(base, '/parking/locations', {
      method: 'POST',
      cookie: owner.cookie,
    });
    const locationId = created.payload?.data?.location?.id;
    assert('draft created', Boolean(locationId));

    await jsonFetch(base, `/parking/locations/${locationId}`, {
      method: 'PATCH',
      cookie: owner.cookie,
      body: {
        name: 'Admin Test Lot',
        capacity: 5,
        onboardingStep: 5,
      },
    });

    const submitted = await jsonFetch(
      base,
      `/parking/locations/${locationId}/submit`,
      { method: 'POST', cookie: owner.cookie },
    );
    assert(
      'submitted under_review',
      submitted.payload?.data?.location?.status === 'under_review',
    );

    const forbidden = await jsonFetch(base, '/admin/parking/locations', {
      cookie: owner.cookie,
    });
    assert(
      'owner forbidden on admin list',
      forbidden.response.status === 403 &&
        forbidden.payload?.error?.code === 'FORBIDDEN',
    );

    const admin = await signIn(base, adminPhone, code);
    assert('admin candidate signed in', Boolean(admin.cookie));

    const pool = getPool();
    await pool.query(`UPDATE pms.users SET role = 'admin' WHERE phone = $1`, [
      adminPhone,
    ]);

    // Role is loaded from DB on each request — no re-login needed.
    const queue = await jsonFetch(
      base,
      '/admin/parking/locations?status=under_review',
      { cookie: admin.cookie },
    );
    assert(
      'admin queue includes location',
      Array.isArray(queue.payload?.data?.locations) &&
        queue.payload.data.locations.some((l) => l.id === locationId),
    );

    const approved = await jsonFetch(
      base,
      `/admin/parking/locations/${locationId}/approve`,
      { method: 'POST', cookie: admin.cookie },
    );
    assert(
      'approved active',
      approved.payload?.data?.location?.status === 'active',
    );

    // Second listing for reject path
    const created2 = await jsonFetch(base, '/parking/locations', {
      method: 'POST',
      cookie: owner.cookie,
    });
    const id2 = created2.payload?.data?.location?.id;
    await jsonFetch(base, `/parking/locations/${id2}`, {
      method: 'PATCH',
      cookie: owner.cookie,
      body: { name: 'Reject Me Lot', capacity: 3, onboardingStep: 5 },
    });
    await jsonFetch(base, `/parking/locations/${id2}/submit`, {
      method: 'POST',
      cookie: owner.cookie,
    });

    const noReason = await jsonFetch(
      base,
      `/admin/parking/locations/${id2}/reject`,
      { method: 'POST', cookie: admin.cookie, body: {} },
    );
    assert(
      'reject without reason fails',
      noReason.response.status === 400,
    );

    const rejected = await jsonFetch(
      base,
      `/admin/parking/locations/${id2}/reject`,
      {
        method: 'POST',
        cookie: admin.cookie,
        body: { reason: 'Incomplete address' },
      },
    );
    assert(
      'rejected with note',
      rejected.payload?.data?.location?.status === 'rejected' &&
        rejected.payload?.data?.location?.reviewNote === 'Incomplete address',
    );

    const ownerList = await jsonFetch(base, '/parking/locations', {
      cookie: owner.cookie,
    });
    const rejectedRow = (ownerList.payload?.data?.locations || []).find(
      (l) => l.id === id2,
    );
    assert(
      'owner sees reject note',
      rejectedRow?.status === 'rejected' &&
        rejectedRow?.reviewNote === 'Incomplete address',
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await closeDatabase();
  }

  if (failed > 0) {
    console.error(`${failed} admin parking test(s) failed`);
    process.exit(1);
  }
  console.log('All admin parking tests passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
