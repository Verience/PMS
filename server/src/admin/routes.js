const express = require('express');
const { sendSuccess, asyncHandler } = require('../common');
const { requireAuth, requireAdmin } = require('../auth/middleware');
const {
  COOKIE_NAME,
  cookieOptions,
  loginAdminWithPassword,
} = require('../auth/service');
const {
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
} = require('./service');
const {
  getBookingStats,
  listBookings,
  getBooking,
  manualCloseBooking,
} = require('./bookingsService');
const {
  listDisputes,
  getDispute,
  openDispute,
  resolveDispute,
  holdSettlement,
  releaseSettlement,
} = require('./disputesService');

function createAdminRouter() {
  const router = express.Router();

  router.post(
    '/auth/login',
    asyncHandler(async (req, res) => {
      const result = await loginAdminWithPassword(
        req.body?.email,
        req.body?.password,
        {
          userAgent: req.headers['user-agent'],
          ip: req.ip,
        },
      );

      res.cookie(COOKIE_NAME, result.token, cookieOptions());
      sendSuccess(
        res,
        { user: result.user, sessionToken: result.token },
        'Signed in',
      );
    }),
  );

  router.use(requireAuth, requireAdmin);

  /* Parking */
  router.get(
    '/parking/locations',
    asyncHandler(async (req, res) => {
      const locations = await listParkingLocations(req.query || {});
      sendSuccess(res, { locations }, 'OK');
    }),
  );

  router.get(
    '/parking/locations/:id',
    asyncHandler(async (req, res) => {
      const location = await getParkingLocation(req.params.id);
      sendSuccess(res, { location }, 'OK');
    }),
  );

  router.post(
    '/parking/locations/:id/approve',
    asyncHandler(async (req, res) => {
      const location = await approveParkingLocation(req.user, req.params.id);
      sendSuccess(res, { location }, 'Parking approved');
    }),
  );

  router.post(
    '/parking/locations/:id/reject',
    asyncHandler(async (req, res) => {
      const location = await rejectParkingLocation(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { location }, 'Parking rejected');
    }),
  );

  router.post(
    '/parking/locations/:id/request-documents',
    asyncHandler(async (req, res) => {
      const location = await requestParkingDocuments(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { location }, 'More documents requested');
    }),
  );

  router.post(
    '/parking/locations/:id/suspend',
    asyncHandler(async (req, res) => {
      const location = await suspendParkingLocation(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { location }, 'Parking suspended');
    }),
  );

  router.post(
    '/parking/locations/:id/restore',
    asyncHandler(async (req, res) => {
      const location = await restoreParkingLocation(req.user, req.params.id);
      sendSuccess(res, { location }, 'Parking restored');
    }),
  );

  /* Owner applications */
  router.get(
    '/owners/applications',
    asyncHandler(async (req, res) => {
      const applications = await listApplications(req.query || {});
      sendSuccess(res, { applications }, 'OK');
    }),
  );

  router.get(
    '/owners/applications/:userId',
    asyncHandler(async (req, res) => {
      const application = await getApplication(req.params.userId);
      sendSuccess(res, { application }, 'OK');
    }),
  );

  router.post(
    '/owners/applications/:userId/approve',
    asyncHandler(async (req, res) => {
      const application = await decideApplication(
        req.user,
        req.params.userId,
        'verified',
        req.body || {},
      );
      sendSuccess(res, { application }, 'Application approved');
    }),
  );

  router.post(
    '/owners/applications/:userId/reject',
    asyncHandler(async (req, res) => {
      const application = await decideApplication(
        req.user,
        req.params.userId,
        'rejected',
        req.body || {},
      );
      sendSuccess(res, { application }, 'Application rejected');
    }),
  );

  router.post(
    '/owners/applications/:userId/request-documents',
    asyncHandler(async (req, res) => {
      const application = await decideApplication(
        req.user,
        req.params.userId,
        'need_more_documents',
        req.body || {},
      );
      sendSuccess(res, { application }, 'More documents requested');
    }),
  );

  router.post(
    '/owners/:userId/suspend',
    asyncHandler(async (req, res) => {
      const owner = await suspendOwnerAccount(
        req.user,
        req.params.userId,
        req.body || {},
      );
      sendSuccess(res, { owner }, 'Owner suspended');
    }),
  );

  router.post(
    '/owners/:userId/restore',
    asyncHandler(async (req, res) => {
      const owner = await restoreOwnerAccount(req.user, req.params.userId);
      sendSuccess(res, { owner }, 'Owner restored');
    }),
  );

  /* KYC */
  router.get(
    '/kyc/cases',
    asyncHandler(async (req, res) => {
      const cases = await listKycCases(req.query || {});
      sendSuccess(res, { cases }, 'OK');
    }),
  );

  router.get(
    '/kyc/cases/:userId',
    asyncHandler(async (req, res) => {
      const kycCase = await getKycCaseForAdmin(req.user, req.params.userId);
      sendSuccess(res, { case: kycCase }, 'OK');
    }),
  );

  router.post(
    '/kyc/cases/:userId/decide',
    asyncHandler(async (req, res) => {
      const kycCase = await decideKyc(
        req.user,
        req.params.userId,
        req.body || {},
      );
      sendSuccess(res, { case: kycCase }, 'KYC decision saved');
    }),
  );

  /* Bookings monitor */
  router.get(
    '/bookings/stats',
    asyncHandler(async (_req, res) => {
      const stats = await getBookingStats();
      sendSuccess(res, { stats }, 'OK');
    }),
  );

  router.get(
    '/bookings',
    asyncHandler(async (req, res) => {
      const bookings = await listBookings(req.query || {});
      sendSuccess(res, { bookings }, 'OK');
    }),
  );

  router.get(
    '/bookings/:id',
    asyncHandler(async (req, res) => {
      const booking = await getBooking(req.params.id);
      sendSuccess(res, { booking }, 'OK');
    }),
  );

  router.post(
    '/bookings/:id/manual-close',
    asyncHandler(async (req, res) => {
      const booking = await manualCloseBooking(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { booking }, 'Booking closed manually');
    }),
  );

  /* Disputes */
  router.get(
    '/disputes',
    asyncHandler(async (req, res) => {
      const disputes = await listDisputes(req.query || {});
      sendSuccess(res, { disputes }, 'OK');
    }),
  );

  router.post(
    '/disputes',
    asyncHandler(async (req, res) => {
      const dispute = await openDispute(req.user, req.body || {});
      sendSuccess(res, { dispute }, 'Dispute opened');
    }),
  );

  router.get(
    '/disputes/:id',
    asyncHandler(async (req, res) => {
      const dispute = await getDispute(req.params.id);
      sendSuccess(res, { dispute }, 'OK');
    }),
  );

  router.post(
    '/disputes/:id/resolve',
    asyncHandler(async (req, res) => {
      const dispute = await resolveDispute(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { dispute }, 'Dispute resolved');
    }),
  );

  router.post(
    '/disputes/:id/hold-settlement',
    asyncHandler(async (req, res) => {
      const dispute = await holdSettlement(req.user, req.params.id);
      sendSuccess(res, { dispute }, 'Settlement held');
    }),
  );

  router.post(
    '/disputes/:id/release-settlement',
    asyncHandler(async (req, res) => {
      const dispute = await releaseSettlement(req.user, req.params.id);
      sendSuccess(res, { dispute }, 'Settlement hold released');
    }),
  );

  return router;
}

module.exports = { createAdminRouter };
