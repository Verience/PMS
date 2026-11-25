const { AppError } = require('../common/errors');
const { logger } = require('../common/logger');
const repo = require('./repository');
const { writeAdminAudit } = require('./audit');
const {
  attachImagesToLocation,
  attachImagesToLocations,
} = require('../parking/imagesService');

const PARKING_STATUS_FILTERS = new Set([
  'draft',
  'under_review',
  'need_more_documents',
  'approved',
  'rejected',
  'active',
  'suspended',
]);

const APPLICATION_STATUS_FILTERS = new Set([
  'draft',
  'under_review',
  'need_more_documents',
  'verified',
  'rejected',
  'suspended',
]);

const KYC_STATUS_FILTERS = new Set([
  'not_submitted',
  'pending',
  'verified',
  'rejected',
  'need_more_documents',
]);

const KYC_DECISION_STATUSES = new Set([
  'verified',
  'rejected',
  'need_more_documents',
]);

const APPLICATION_DECISION_FROM = new Set([
  'under_review',
  'need_more_documents',
]);

function requireReason(body, label = 'A reason') {
  const reasonRaw = body?.reason;
  if (typeof reasonRaw !== 'string' || !reasonRaw.trim()) {
    throw new AppError('VALIDATION_ERROR', `${label} is required.`, 400);
  }
  const reason = reasonRaw.trim();
  if (reason.length > 500) {
    throw new AppError(
      'VALIDATION_ERROR',
      `${label} is too long (max 500).`,
      400,
    );
  }
  return reason;
}

async function audit(adminUser, action, entityType, entityId, meta) {
  await writeAdminAudit(adminUser, action, entityType, entityId, meta);
}

/* ─── Parking ───────────────────────────────────────────────────────────── */

async function listParkingLocations(query = {}) {
  let status = query.status;
  if (status === undefined || status === null || status === '') {
    status = 'under_review';
  }
  if (typeof status !== 'string' || !PARKING_STATUS_FILTERS.has(status)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }
  const rows = await repo.listLocations(status);
  const locations = rows.map(repo.toAdminLocation);
  return attachImagesToLocations(locations);
}

async function getParkingLocation(id) {
  const row = await repo.findById(id);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  return attachImagesToLocation(repo.toAdminLocation(row));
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

  await audit(adminUser, 'parking_approved', 'parking_location', id, {});
  logger.info('Parking location approved', { adminUserId: adminUser.id, id });

  return repo.toAdminLocation(await repo.findById(id));
}

async function rejectParkingLocation(adminUser, id, body = {}) {
  const reason = requireReason(body, 'A reject reason');
  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (
    current.status !== 'under_review' &&
    current.status !== 'need_more_documents'
  ) {
    throw new AppError(
      'CONFLICT',
      'Only under-review or need-more-documents locations can be rejected.',
      409,
    );
  }

  const updated = await repo.reject(id, adminUser.id, reason);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not reject location.', 409);
  }

  await audit(adminUser, 'parking_rejected', 'parking_location', id, {
    reason,
  });
  logger.info('Parking location rejected', { adminUserId: adminUser.id, id });

  return repo.toAdminLocation(await repo.findById(id));
}

async function requestParkingDocuments(adminUser, id, body = {}) {
  const reason = requireReason(body, 'A document request reason');
  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (current.status !== 'under_review') {
    throw new AppError(
      'CONFLICT',
      'Only locations under review can request more documents.',
      409,
    );
  }

  const updated = await repo.requestMoreDocs(id, adminUser.id, reason);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not request documents.', 409);
  }

  await audit(adminUser, 'parking_need_more_documents', 'parking_location', id, {
    reason,
  });
  logger.info('Parking need more documents', { adminUserId: adminUser.id, id });

  return repo.toAdminLocation(await repo.findById(id));
}

async function suspendParkingLocation(adminUser, id, body = {}) {
  const reason = requireReason(body, 'A suspension reason');
  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (current.status !== 'active') {
    throw new AppError(
      'CONFLICT',
      'Only active locations can be suspended.',
      409,
    );
  }

  const updated = await repo.suspendLocation(id, adminUser.id, reason);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not suspend location.', 409);
  }

  await audit(adminUser, 'parking_suspended', 'parking_location', id, {
    reason,
  });
  logger.info('Parking location suspended', { adminUserId: adminUser.id, id });

  return repo.toAdminLocation(await repo.findById(id));
}

async function restoreParkingLocation(adminUser, id) {
  const current = await repo.findById(id);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  if (current.status !== 'suspended') {
    throw new AppError(
      'CONFLICT',
      'Only suspended locations can be restored.',
      409,
    );
  }

  const updated = await repo.restoreLocation(id, adminUser.id);
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not restore location.', 409);
  }

  await audit(adminUser, 'parking_restored', 'parking_location', id, {});
  logger.info('Parking location restored', { adminUserId: adminUser.id, id });

  return repo.toAdminLocation(await repo.findById(id));
}

/* ─── Applications ──────────────────────────────────────────────────────── */

async function listApplications(query = {}) {
  let status = query.status;
  if (status === undefined || status === null || status === '') {
    status = 'under_review';
  }
  if (status === 'all') {
    status = null;
  } else if (
    typeof status !== 'string' ||
    !APPLICATION_STATUS_FILTERS.has(status)
  ) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }
  const rows = await repo.listApplications(status);
  return rows.map(repo.toAdminApplication);
}

async function getApplication(userId) {
  const row = await repo.findApplication(userId);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Owner application not found.', 404);
  }
  return repo.toAdminApplication(row);
}

async function decideApplication(adminUser, userId, nextStatus, body = {}) {
  const current = await repo.findApplication(userId);
  if (!current) {
    throw new AppError('NOT_FOUND', 'Owner application not found.', 404);
  }
  if (!APPLICATION_DECISION_FROM.has(current.profile_status)) {
    throw new AppError(
      'CONFLICT',
      'Application is not in a reviewable state.',
      409,
    );
  }

  let reviewNote = null;
  if (nextStatus === 'rejected' || nextStatus === 'need_more_documents') {
    reviewNote = requireReason(body, 'A reason');
  } else if (nextStatus === 'verified') {
    reviewNote = null;
  } else {
    throw new AppError('VALIDATION_ERROR', 'Invalid application decision.', 400);
  }

  const updated = await repo.setApplicationStatus(
    userId,
    adminUser.id,
    nextStatus,
    reviewNote,
  );
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not update application.', 409);
  }

  await audit(adminUser, `application_${nextStatus}`, 'owner_application', userId, {
    reason: reviewNote,
  });
  logger.info('Owner application decided', {
    adminUserId: adminUser.id,
    userId,
    nextStatus,
  });

  return repo.toAdminApplication(await repo.findApplication(userId));
}

/* ─── KYC ───────────────────────────────────────────────────────────────── */

async function listKycCases(query = {}) {
  let status = query.status;
  if (status === undefined || status === null || status === '') {
    status = 'pending';
  }
  if (status === 'all') {
    status = null;
  } else if (typeof status !== 'string' || !KYC_STATUS_FILTERS.has(status)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid status filter.', 400);
  }
  const rows = await repo.listKycCases(status);
  return rows.map(repo.toAdminKyc);
}

async function getKycCaseForAdmin(adminUser, userId) {
  const row = await repo.findKyc(userId);
  if (!row) {
    throw new AppError('NOT_FOUND', 'KYC case not found.', 404);
  }
  await audit(adminUser, 'kyc_viewed', 'owner_kyc', userId, {});
  return repo.toAdminKyc(row);
}

async function decideKyc(adminUser, userId, body = {}) {
  const overall = body.overallStatus;
  if (typeof overall !== 'string' || !KYC_DECISION_STATUSES.has(overall)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'overallStatus must be verified, rejected, or need_more_documents.',
      400,
    );
  }

  let reviewNote = null;
  if (overall === 'rejected' || overall === 'need_more_documents') {
    reviewNote = requireReason(body, 'A reason');
  }

  const fieldStatuses = {};
  for (const key of [
    'aadhaarStatus',
    'panStatus',
    'faceStatus',
    'bankStatus',
  ]) {
    if (body[key] !== undefined) {
      if (
        typeof body[key] !== 'string' ||
        !KYC_STATUS_FILTERS.has(body[key])
      ) {
        throw new AppError('VALIDATION_ERROR', `Invalid ${key}.`, 400);
      }
      fieldStatuses[key] = body[key];
    }
  }

  await repo.ensureKyc(userId);
  const updated = await repo.updateKycDecision(userId, adminUser.id, {
    ...fieldStatuses,
    overallStatus: overall,
    reviewNote,
  });
  if (!updated) {
    throw new AppError('NOT_FOUND', 'KYC case not found.', 404);
  }

  await audit(adminUser, `kyc_${overall}`, 'owner_kyc', userId, {
    reason: reviewNote,
    fields: fieldStatuses,
  });
  logger.info('KYC decided', { adminUserId: adminUser.id, userId, overall });

  return repo.toAdminKyc(await repo.findKyc(userId));
}

/* ─── Account suspend ───────────────────────────────────────────────────── */

async function suspendOwnerAccount(adminUser, userId, body = {}) {
  const reason = requireReason(body, 'A suspension reason');
  const user = await repo.findOwnerUser(userId);
  if (!user) {
    throw new AppError('NOT_FOUND', 'Owner not found.', 404);
  }
  if (user.role === 'admin') {
    throw new AppError('FORBIDDEN', 'Cannot suspend an admin account.', 403);
  }
  if (user.status === 'suspended') {
    throw new AppError('CONFLICT', 'Account is already suspended.', 409);
  }

  const updated = await repo.setUserStatus(userId, 'suspended');
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not suspend account.', 409);
  }

  // Also mark profile suspended when present
  const app = await repo.findApplication(userId);
  if (app) {
    await repo.setApplicationStatus(
      userId,
      adminUser.id,
      'suspended',
      reason,
    );
  }

  await audit(adminUser, 'owner_suspended', 'user', userId, { reason });
  logger.info('Owner account suspended', { adminUserId: adminUser.id, userId });

  return {
    id: updated.id,
    phone: updated.phone,
    email: updated.email,
    displayName: updated.display_name,
    role: updated.role,
    status: updated.status,
  };
}

async function restoreOwnerAccount(adminUser, userId) {
  const user = await repo.findOwnerUser(userId);
  if (!user) {
    throw new AppError('NOT_FOUND', 'Owner not found.', 404);
  }
  if (user.status !== 'suspended') {
    throw new AppError('CONFLICT', 'Account is not suspended.', 409);
  }

  const updated = await repo.setUserStatus(userId, 'active');
  if (!updated) {
    throw new AppError('CONFLICT', 'Could not restore account.', 409);
  }

  const app = await repo.findApplication(userId);
  if (app && app.profile_status === 'suspended') {
    await repo.setApplicationStatus(
      userId,
      adminUser.id,
      'under_review',
      null,
    );
  }

  await audit(adminUser, 'owner_restored', 'user', userId, {});
  logger.info('Owner account restored', { adminUserId: adminUser.id, userId });

  return {
    id: updated.id,
    phone: updated.phone,
    email: updated.email,
    displayName: updated.display_name,
    role: updated.role,
    status: updated.status,
  };
}

module.exports = {
  listParkingLocations,
  getParkingLocation,
  approveParkingLocation,
  rejectParkingLocation,
  requestParkingDocuments,
  suspendParkingLocation,
  restoreParkingLocation,
  listApplications,
  getApplication,
  decideApplication,
  listKycCases,
  getKycCaseForAdmin,
  decideKyc,
  suspendOwnerAccount,
  restoreOwnerAccount,
};
