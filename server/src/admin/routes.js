const express = require('express');
const { sendSuccess, asyncHandler } = require('../common');
const {
  requireAuth,
  requireAdmin,
} = require('../auth/middleware');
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
} = require('./service');

function createAdminRouter() {
  const router = express.Router();

  // Public — Admin email/password login (not owner OTP)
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

  return router;
}

module.exports = { createAdminRouter };
