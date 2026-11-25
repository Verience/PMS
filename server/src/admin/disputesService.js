const { AppError } = require('../common/errors');
const { logger } = require('../common/logger');
const repo = require('./disputesRepository');
const bookingsRepo = require('./bookingsRepository');
const { writeAdminAudit } = require('./audit');

const STATUS_FILTERS = new Set(['open', 'resolved']);
const OUTCOMES = new Set(['favor_driver', 'favor_owner', 'split', 'other']);

async function audit(adminUser, action, entityId, meta) {
  await writeAdminAudit(adminUser, action, 'dispute', entityId, meta);
}

function requireText(value, label, max = 500) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('VALIDATION_ERROR', `${label} is required.`, 400);
  }
  const text = value.trim();
  if (text.length > max) {
    throw new AppError(
      'VALIDATION_ERROR',
      `${label} is too long (max ${max}).`,
      400,
    );
  }
  return text;
}

async function listDisputes(query = {}) {
  let status = query.status;
  if (status === undefined || status === null || status === '') {
    status = 'open';
  } else if (status === 'all') {
    status = null;
  } else if (typeof status !== 'string' || !STATUS_FILTERS.has(status)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }
  const rows = await repo.listDisputes(status);
  return rows.map(repo.toAdminDispute);
}

async function getDispute(id) {
  const row = await repo.findDispute(id);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Dispute not found.', 404);
  }
  return repo.toAdminDispute(row);
}

async function openDispute(adminUser, body = {}) {
  const bookingId = body.bookingId;
  if (typeof bookingId !== 'string' || !bookingId.trim()) {
    throw new AppError('VALIDATION_ERROR', 'bookingId is required.', 400);
  }

  const booking = await bookingsRepo.findBooking(bookingId.trim());
  if (!booking) {
    throw new AppError('NOT_FOUND', 'Booking not found.', 404);
  }

  const reason = requireText(body.reason, 'A dispute reason');
  const evidenceNote =
    body.evidenceNote !== undefined && body.evidenceNote !== null
      ? requireText(String(body.evidenceNote), 'Evidence note', 2000)
      : null;

  const created = await repo.createDispute({
    bookingId: bookingId.trim(),
    openedByRole: 'admin',
    reason,
    evidenceNote,
    settlementHold: Boolean(body.settlementHold),
  });

  await audit(adminUser, 'dispute_opened', created.id, {
    bookingId,
    settlementHold: Boolean(body.settlementHold),
  });
  logger.info('Dispute opened', {
    adminUserId: adminUser.id,
    disputeId: created.id,
  });

  return repo.toAdminDispute(await repo.findDispute(created.id));
}

async function resolveDispute(adminUser, id, body = {}) {
  const outcome = body.outcome;
  if (typeof outcome !== 'string' || !OUTCOMES.has(outcome)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'outcome must be favor_driver, favor_owner, split, or other.',
      400,
    );
  }
  const resolutionNote = requireText(body.note || body.resolutionNote, 'A resolution note');

  const current = await repo.findDispute(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Dispute not found.', 404);
  }
  if (current.status !== 'open') {
    throw new AppError('CONFLICT', 'Dispute is already resolved.', 409);
  }

  const updated = await repo.resolveDispute(
    id,
    adminUser.id,
    outcome,
    resolutionNote,
  );
  if (!updated) {
    throw new AppError('CONFLICT', 'Dispute is already resolved.', 409);
  }

  await audit(adminUser, 'dispute_resolved', id, { outcome });
  logger.info('Dispute resolved', { adminUserId: adminUser.id, id, outcome });

  return repo.toAdminDispute(await repo.findDispute(id));
}

async function holdSettlement(adminUser, id) {
  const current = await repo.findDispute(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Dispute not found.', 404);
  }
  if (current.status !== 'open') {
    throw new AppError('CONFLICT', 'Only open disputes can hold settlement.', 409);
  }
  const updated = await repo.setSettlementHold(id, true);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not hold settlement.', 409);
  }
  await audit(adminUser, 'dispute_hold', id, {});
  return repo.toAdminDispute(await repo.findDispute(id));
}

async function releaseSettlement(adminUser, id) {
  const current = await repo.findDispute(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Dispute not found.', 404);
  }
  if (current.status !== 'open') {
    throw new AppError(
      'CONFLICT',
      'Only open disputes can release settlement hold.',
      409,
    );
  }
  const updated = await repo.setSettlementHold(id, false);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not release settlement.', 409);
  }
  await audit(adminUser, 'dispute_release', id, {});
  return repo.toAdminDispute(await repo.findDispute(id));
}

module.exports = {
  listDisputes,
  getDispute,
  openDispute,
  resolveDispute,
  holdSettlement,
  releaseSettlement,
};
