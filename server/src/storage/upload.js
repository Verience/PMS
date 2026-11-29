const path = require('path');
const { randomUUID } = require('crypto');
const { AppError } = require('../common/errors');
const {
  getSupabase,
  getSpaceBucket,
  getPfpBucket,
} = require('./client');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_BYTES = 8 * 1024 * 1024;

function assertImageFile(file) {
  if (!file || !file.buffer) {
    throw new AppError('VALIDATION_ERROR', 'Image file is required.', 400);
  }
  if (file.size > MAX_BYTES) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Image must be 8MB or smaller.',
      400,
    );
  }
  const mime = String(file.mimetype || '').toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Use a JPEG, PNG, WebP, or HEIC image.',
      400,
    );
  }
  return mime;
}

function extensionForMime(mime, originalName) {
  const fromName = path.extname(originalName || '').toLowerCase();
  if (fromName && fromName.length <= 5) {
    return fromName;
  }
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/heic' || mime === 'image/heif') return '.heic';
  return '.jpg';
}

async function uploadObject({ bucket, objectPath, file, upsert = false }) {
  const mime = assertImageFile(file);
  const supabase = getSupabase();

  const { error } = await supabase.storage.from(bucket).upload(
    objectPath,
    file.buffer,
    {
      contentType: mime,
      upsert,
    },
  );

  if (error) {
    throw new AppError(
      'STORAGE_UPLOAD_FAILED',
      error.message || 'Could not upload image.',
      502,
    );
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return {
    path: objectPath,
    publicUrl: data?.publicUrl || null,
  };
}

async function removeObject(bucket, objectPath) {
  if (!objectPath) return;
  const supabase = getSupabase();
  const { error } = await supabase.storage.from(bucket).remove([objectPath]);
  if (error) {
    throw new AppError(
      'STORAGE_DELETE_FAILED',
      error.message || 'Could not delete image.',
      502,
    );
  }
}

async function uploadProfileAvatar(userId, file) {
  const mime = assertImageFile(file);
  const ext = extensionForMime(mime, file.originalname);
  const objectPath = `owners/${userId}/avatar-${randomUUID()}${ext}`;
  return uploadObject({
    bucket: getPfpBucket(),
    objectPath,
    file,
    upsert: false,
  });
}

async function deleteProfileAvatar(objectPath) {
  return removeObject(getPfpBucket(), objectPath);
}

async function uploadParkingImage(ownerUserId, parkingId, file) {
  const mime = assertImageFile(file);
  const ext = extensionForMime(mime, file.originalname);
  const objectPath = `owners/${ownerUserId}/spaces/${parkingId}/${randomUUID()}${ext}`;
  return uploadObject({
    bucket: getSpaceBucket(),
    objectPath,
    file,
    upsert: false,
  });
}

async function deleteParkingImage(objectPath) {
  return removeObject(getSpaceBucket(), objectPath);
}

module.exports = {
  MAX_BYTES,
  ALLOWED_MIME,
  assertImageFile,
  uploadProfileAvatar,
  deleteProfileAvatar,
  uploadParkingImage,
  deleteParkingImage,
};
