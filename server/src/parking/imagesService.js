const { AppError } = require('../common/errors');
const { logger } = require('../common/logger');
const {
  uploadParkingImage,
  deleteParkingImage,
} = require('../storage');
const parkingRepo = require('./repository');
const imagesRepo = require('./imagesRepository');

async function requireOwnedLocation(user, locationId) {
  const row = await parkingRepo.findByIdForOwner(locationId, user.id);
  if (!row) {
    throw new AppError('NOT_FOUND', 'Parking location not found.', 404);
  }
  return parkingRepo.toPublicLocation(row);
}

async function listImages(user, locationId) {
  await requireOwnedLocation(user, locationId);
  const rows = await imagesRepo.listByLocation(locationId);
  return rows.map(imagesRepo.toPublicImage);
}

async function attachImagesToLocations(locations) {
  if (!Array.isArray(locations) || locations.length === 0) {
    return locations;
  }
  const ids = locations.map((loc) => loc.id).filter(Boolean);
  const rows = await imagesRepo.listByLocations(ids);
  const byLocation = new Map();
  for (const row of rows) {
    const list = byLocation.get(row.parking_location_id) || [];
    list.push(imagesRepo.toPublicImage(row));
    byLocation.set(row.parking_location_id, list);
  }
  return locations.map((loc) => {
    const images = byLocation.get(loc.id) || [];
    const cover = images.find((img) => img.isCover) || images[0] || null;
    return {
      ...loc,
      images,
      coverImageUrl: cover?.publicUrl || null,
    };
  });
}

async function attachImagesToLocation(location) {
  if (!location) return location;
  const [withImages] = await attachImagesToLocations([location]);
  return withImages;
}

async function addImage(user, locationId, file) {
  await requireOwnedLocation(user, locationId);
  const count = await imagesRepo.countByLocation(locationId);
  if (count >= imagesRepo.MAX_IMAGES_PER_LOCATION) {
    throw new AppError(
      'VALIDATION_ERROR',
      `You can upload up to ${imagesRepo.MAX_IMAGES_PER_LOCATION} photos per parking.`,
      400,
    );
  }

  const uploaded = await uploadParkingImage(user.id, locationId, file);
  if (!uploaded.publicUrl) {
    throw new AppError(
      'STORAGE_UPLOAD_FAILED',
      'Upload succeeded but no public URL was returned. Check that bucket SpaceImg is public.',
      502,
    );
  }

  const row = await imagesRepo.insertImage({
    parkingLocationId: locationId,
    ownerUserId: user.id,
    storagePath: uploaded.path,
    publicUrl: uploaded.publicUrl,
    sortOrder: count,
    isCover: count === 0,
  });

  logger.info('Parking image uploaded', {
    userId: user.id,
    locationId,
    imageId: row.id,
  });

  return imagesRepo.toPublicImage(row);
}

async function setCoverImage(user, locationId, imageId) {
  await requireOwnedLocation(user, locationId);
  const updated = await imagesRepo.setCover(imageId, locationId, user.id);
  if (!updated) {
    throw new AppError('NOT_FOUND', 'Image not found.', 404);
  }
  logger.info('Parking cover image set', {
    userId: user.id,
    locationId,
    imageId,
  });
  return imagesRepo.toPublicImage(updated);
}

async function removeImage(user, locationId, imageId) {
  await requireOwnedLocation(user, locationId);
  const existing = await imagesRepo.findByIdForOwner(imageId, user.id);
  if (!existing || existing.parking_location_id !== locationId) {
    throw new AppError('NOT_FOUND', 'Image not found.', 404);
  }

  const deleted = await imagesRepo.deleteImage(imageId, user.id);
  if (!deleted) {
    throw new AppError('NOT_FOUND', 'Image not found.', 404);
  }

  try {
    await deleteParkingImage(deleted.storage_path);
  } catch (err) {
    logger.info('Parking image storage cleanup skipped', {
      userId: user.id,
      imageId,
      errMessage: err.message,
    });
  }

  if (deleted.is_cover) {
    const remaining = await imagesRepo.listByLocation(locationId);
    if (remaining[0]) {
      await imagesRepo.setCover(remaining[0].id, locationId, user.id);
    }
  }

  logger.info('Parking image deleted', {
    userId: user.id,
    locationId,
    imageId,
  });

  return { id: deleted.id };
}

module.exports = {
  listImages,
  attachImagesToLocations,
  attachImagesToLocation,
  addImage,
  setCoverImage,
  removeImage,
};
