const express = require('express');
const { sendSuccess, asyncHandler } = require('../common');
const { requireAuth } = require('../auth/middleware');
const { singleImage } = require('../storage');
const {
  listLocations,
  createLocation,
  getLocation,
  patchLocation,
  updateOperations,
  submitLocation,
  deleteLocation,
} = require('./service');
const {
  listImages,
  addImage,
  setCoverImage,
  removeImage,
} = require('./imagesService');

function createParkingRouter() {
  const router = express.Router();

  router.get(
    '/locations',
    requireAuth,
    asyncHandler(async (req, res) => {
      const locations = await listLocations(req.user);
      sendSuccess(res, { locations }, 'OK');
    }),
  );

  router.post(
    '/locations',
    requireAuth,
    asyncHandler(async (req, res) => {
      const location = await createLocation(req.user);
      sendSuccess(res, { location }, 'Draft created', 201);
    }),
  );

  router.get(
    '/locations/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const location = await getLocation(req.user, req.params.id);
      sendSuccess(res, { location }, 'OK');
    }),
  );

  router.patch(
    '/locations/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const location = await patchLocation(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { location }, 'Draft saved');
    }),
  );

  router.patch(
    '/locations/:id/operations',
    requireAuth,
    asyncHandler(async (req, res) => {
      const location = await updateOperations(
        req.user,
        req.params.id,
        req.body || {},
      );
      sendSuccess(res, { location }, 'Listing updated');
    }),
  );

  router.get(
    '/locations/:id/images',
    requireAuth,
    asyncHandler(async (req, res) => {
      const images = await listImages(req.user, req.params.id);
      sendSuccess(res, { images }, 'OK');
    }),
  );

  router.post(
    '/locations/:id/images',
    requireAuth,
    singleImage('image'),
    asyncHandler(async (req, res) => {
      const image = await addImage(req.user, req.params.id, req.file);
      sendSuccess(res, { image }, 'Image uploaded', 201);
    }),
  );

  router.patch(
    '/locations/:id/images/:imageId',
    requireAuth,
    asyncHandler(async (req, res) => {
      if (req.body?.isCover !== true && req.body?.isCover !== 'true') {
        sendSuccess(res, {}, 'No changes');
        return;
      }
      const image = await setCoverImage(
        req.user,
        req.params.id,
        req.params.imageId,
      );
      sendSuccess(res, { image }, 'Cover updated');
    }),
  );

  router.delete(
    '/locations/:id/images/:imageId',
    requireAuth,
    asyncHandler(async (req, res) => {
      const result = await removeImage(
        req.user,
        req.params.id,
        req.params.imageId,
      );
      sendSuccess(res, result, 'Image deleted');
    }),
  );

  router.post(
    '/locations/:id/submit',
    requireAuth,
    asyncHandler(async (req, res) => {
      const location = await submitLocation(req.user, req.params.id);
      sendSuccess(res, { location }, 'Submitted for review');
    }),
  );

  router.delete(
    '/locations/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const result = await deleteLocation(req.user, req.params.id);
      sendSuccess(res, result, 'Parking deleted');
    }),
  );

  return router;
}

module.exports = { createParkingRouter };
