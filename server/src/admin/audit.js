const { logger } = require('../common/logger');
const repo = require('./repository');

/**
 * Best-effort admin audit write. Failures are logged, never thrown to the caller.
 */
async function writeAdminAudit(
  adminUser,
  action,
  entityType,
  entityId,
  meta,
) {
  try {
    await repo.insertAudit({
      adminUserId: adminUser.id,
      action,
      entityType,
      entityId,
      meta,
    });
  } catch (err) {
    logger.error('Failed to write admin audit event', {
      errMessage: err instanceof Error ? err.message : String(err),
      action,
      entityType,
    });
  }
}

module.exports = { writeAdminAudit };
