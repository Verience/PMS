const { AppError } = require('../common/errors');
const { logger } = require('../common/logger');
const repo = require('./repository');

const ALLOWED_STATUS_FILTERS = new Set([
  'draft',
  'under_review',
  'approved',
  'rejected',
  'active',
]);

async function listParkingLocations(query = {}) {
  let status = query.status;
  if (status === undefined || status === null || status === '') {
    status = 'under_review';
  }
  if (typeof status !== 'string' || !ALLOWED_STATUS_FILTERS.has(status)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }
  const rows = await repo.listLocations(status);
  return rows.map(repo.toAdminLocation);
}

async function getParkingLocation(id) {
  const row = await repo.findById(id);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  return repo.toAdminLocation(row);
}

async function approveParkingLocation(adminUser, id) {
  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (current.status !== 'under_review') {
    throw new AppError(
      'CONFLICT',
      'Only locations under review can be approved.',
      409,
    );
  }

  const updated = await repo.approve(id, adminUser.id);
  if (!updated) {
    throw new AppError(
      'CONFLICT',
      'Only locations under review can be approved.',
      409,
    );
  }

  logger.info('Parking location approved', {
    adminUserId: adminUser.id,
    id,
  });

  const withOwner = await repo.findById(id);
  return repo.toAdminLocation(withOwner);
}

async function rejectParkingLocation(adminUser, id, body = {}) {
  const reasonRaw = body.reason;
  if (typeof reasonRaw !== 'string' || !reasonRaw.trim()) {
    throw new AppError(
      'VALIDATION_ERROR',
      'A reject reason is required.',
      400,
    );
  }
  const reason = reasonRaw.trim();
  if (reason.length > 500) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Reject reason is too long (max 500).',
      400,
    );
  }

  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (current.status !== 'under_review') {
    throw new AppError(
      'CONFLICT',
      'Only locations under review can be rejected.',
      409,
    );
  }

  const updated = await repo.reject(id, adminUser.id, reason);
  if (!updated) {
    throw new AppError(
      'CONFLICT',
      'Only locations under review can be rejected.',
      409,
    );
  }

  logger.info('Parking location rejected', {
    adminUserId: adminUser.id,
    id,
  });

  const withOwner = await repo.findById(id);
  return repo.toAdminLocation(withOwner);
}

module.exports = {
  listParkingLocations,
  getParkingLocation,
  approveParkingLocation,
  rejectParkingLocation,
};
