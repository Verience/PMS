const express = require('express');
const { sendSuccess, asyncHandler } = require('../common');
const { requireAuth } = require('../auth/middleware');
const { singleImage } = require('../storage');
const {
  getOrCreateProfile,
  patchProfile,
  uploadAvatar,
  removeAvatar,
} = require('./service');

function createOwnersRouter() {
  const router = express.Router();

  router.get(
    '/me/profile',
    requireAuth,
    asyncHandler(async (req, res) => {
      const profile = await getOrCreateProfile(req.user);
      sendSuccess(res, { profile }, 'OK');
    }),
  );

  router.patch(
    '/me/profile',
    requireAuth,
    asyncHandler(async (req, res) => {
      const profile = await patchProfile(req.user, req.body || {});
      sendSuccess(res, { profile }, 'Profile saved');
    }),
  );

  router.post(
    '/me/avatar',
    requireAuth,
    singleImage('image'),
    asyncHandler(async (req, res) => {
      const profile = await uploadAvatar(req.user, req.file);
      sendSuccess(res, { profile }, 'Avatar updated');
    }),
  );

  router.delete(
    '/me/avatar',
    requireAuth,
    asyncHandler(async (req, res) => {
      const profile = await removeAvatar(req.user);
      sendSuccess(res, { profile }, 'Avatar removed');
    }),
  );

  return router;
}

module.exports = { createOwnersRouter };
