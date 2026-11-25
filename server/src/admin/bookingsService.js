const { AppError } = require('../common/errors');
const { logger } = require('../common/logger');
const repo = require('./bookingsRepository');
const { writeAdminAudit } = require('./audit');

const STATUS_FILTERS = new Set([
  'pending',
  'confirmed',
  'rejected',
  'checked_in',
  'completed',
  'cancelled',
  'no_show',
  'closed_manual',
]);

async function audit(adminUser, action, entityId, meta) {
  await writeAdminAudit(adminUser, action, 'booking', entityId, meta);
}

async function getBookingStats() {
  return repo.getStats();
}

async function listBookings(query = {}) {
  let status = query.status;
  if (status === '' || status === undefined || status === null) {
    status = null;
  } else if (status === 'all') {
    status = null;
  } else if (typeof status !== 'string' || !STATUS_FILTERS.has(status)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }

  const stuckOnly =
    query.stuck === '1' || query.stuck === 'true' || query.stuck === true;

  const rows = await repo.listBookings({ status, stuckOnly });
  return rows.map(repo.toAdminBooking);
}

async function getBooking(id) {
  const row = await repo.findBooking(id);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Booking not found.', 404);
  }
  return repo.toAdminBooking(row);
}

async function manualCloseBooking(adminUser, id, body = {}) {
  const reasonRaw = body.reason;
  const proofRaw = body.proofRef;

  if (typeof reasonRaw !== 'string' || !reasonRaw.trim()) {
    throw new AppError('VALIDATION_ERROR', 'A close reason is required.', 400);
  }
  const reason = reasonRaw.trim();
  if (reason.length > 500) {
    throw new AppError('VALIDATION_ERROR', 'Reason is too long (max 500).', 400);
  }

  if (typeof proofRaw !== 'string' || !proofRaw.trim()) {
    throw new AppError(
      'VALIDATION_ERROR',
      'A proof reference is required (URL or note id).',
      400,
    );
  }
  const proofRef = proofRaw.trim();
  if (proofRef.length > 500) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Proof reference is too long (max 500).',
      400,
    );
  }

  const current = await repo.findBooking(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Booking not found.', 404);
  }
  if (current.status !== 'checked_in') {
    throw new AppError(
      'CONFLICT',
      'Only checked-in bookings can be manually closed.',
      409,
    );
  }

  const updated = await repo.manualClose(id, adminUser.id, reason, proofRef);
  if (!updated) {
    throw new AppError(
      'CONFLICT',
      'Only checked-in bookings can be manually closed.',
      409,
    );
  }

  await audit(adminUser, 'booking_manual_closed', id, { reason, proofRef });
  logger.info('Booking manually closed', { adminUserId: adminUser.id, id });

  return repo.toAdminBooking(await repo.findBooking(id));
}

module.exports = {
  getBookingStats,
  listBookings,
  getBooking,
  manualCloseBooking,
};
