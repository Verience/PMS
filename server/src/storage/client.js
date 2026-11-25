const { createClient } = require('@supabase/supabase-js');
const { AppError } = require('../common/errors');

let client = null;

function getSupabaseConfig() {
  const url = typeof process.env.SUPABASE_URL === 'string'
    ? process.env.SUPABASE_URL.trim()
    : '';
  const serviceRoleKey =
    typeof process.env.SUPABASE_SERVICE_ROLE_KEY === 'string'
      ? process.env.SUPABASE_SERVICE_ROLE_KEY.trim()
      : '';

  return { url, serviceRoleKey };
}

function isStorageConfigured() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  return Boolean(url && serviceRoleKey);
}

function getSupabase() {
  if (!isStorageConfigured()) {
    throw new AppError(
      'STORAGE_NOT_CONFIGURED',
      'Image storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.',
      503,
    );
  }

  if (!client) {
    const { url, serviceRoleKey } = getSupabaseConfig();
    client = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return client;
}

function getSpaceBucket() {
  return (process.env.SUPABASE_SPACE_BUCKET || 'SpaceImg').trim() || 'SpaceImg';
}

function getPfpBucket() {
  return (process.env.SUPABASE_PFP_BUCKET || 'PfpImg').trim() || 'PfpImg';
}

module.exports = {
  getSupabase,
  isStorageConfigured,
  getSpaceBucket,
  getPfpBucket,
};
