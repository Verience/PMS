const { logger } = require('../common/logger');
const { AppError } = require('../common/errors');

/** @type {import('pg').Pool | null} */
let pool = null;
let lastError = null;
let ready = false;

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  return typeof url === 'string' && url.trim() ? url.trim() : '';
}

/**
 * Create a PostgreSQL pool when DATABASE_URL is set.
 * Does not throw if URL is missing — Phase 1 allows running without a DB.
 */
async function initDatabase() {
  const databaseUrl = getDatabaseUrl();

  if (!databaseUrl) {
    pool = null;
    lastError = null;
    ready = false;
    logger.info('Database skipped — DATABASE_URL is not set');
    return getDatabaseStatus();
  }

  const { Pool } = require('pg');

  pool = new Pool({
    connectionString: databaseUrl,
    // Keep MVP pool small until load patterns are known
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  pool.on('error', (err) => {
    ready = false;
    lastError = err.message || err.code || String(err);
    logger.error('Unexpected PostgreSQL pool error', {
      errMessage: lastError,
    });
  });

  try {
    const client = await pool.connect();
    client.release();
    lastError = null;
    ready = true;
    logger.info('Database pool connected');
  } catch (err) {
    ready = false;
    lastError =
      (err && err.message) ||
      (err && err.code) ||
      String(err) ||
      'connection refused';
    logger.error('Database connection failed', {
      errMessage: lastError,
    });
  }

  return getDatabaseStatus();
}

function getPool() {
  return pool;
}

function requirePool() {
  const status = getDatabaseStatus();
  if (!status.connected) {
    throw new AppError(
      'DATABASE_UNAVAILABLE',
      'Database is not available. Check DATABASE_URL and that PostgreSQL is running.',
      503,
    );
  }
  return getPool();
}

async function withDb(fn) {
  try {
    return await fn(requirePool());
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    const code = err && err.code;
    if (
      code === 'ECONNREFUSED' ||
      code === 'ENOTFOUND' ||
      code === 'ETIMEDOUT' ||
      (err && err.name === 'AggregateError')
    ) {
      throw new AppError(
        'DATABASE_UNAVAILABLE',
        'Database is not available. Check DATABASE_URL and that PostgreSQL is running.',
        503,
      );
    }
    throw err;
  }
}

function getDatabaseStatus() {
  const configured = Boolean(getDatabaseUrl());

  if (!configured) {
    return {
      configured: false,
      connected: false,
      message: 'DATABASE_URL is not set',
    };
  }

  if (!pool) {
    return {
      configured: true,
      connected: false,
      message: 'Database pool not initialized',
    };
  }

  if (!ready) {
    return {
      configured: true,
      connected: false,
      message: 'Database connection failed',
      detail:
        lastError && String(lastError).toLowerCase().includes('password')
          ? 'Authentication or connection rejected'
          : lastError || 'unavailable',
    };
  }

  return {
    configured: true,
    connected: true,
    message: 'Database pool ready',
  };
}

async function closeDatabase() {
  if (!pool) {
    return;
  }

  await pool.end();
  pool = null;
  lastError = null;
  ready = false;
  logger.info('Database pool closed');
}

module.exports = {
  initDatabase,
  getPool,
  requirePool,
  withDb,
  getDatabaseStatus,
  closeDatabase,
};
