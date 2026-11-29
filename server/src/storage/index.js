const {
  getSupabase,
  isStorageConfigured,
  getSpaceBucket,
  getPfpBucket,
} = require('./client');
const {
  uploadProfileAvatar,
  deleteProfileAvatar,
  uploadParkingImage,
  deleteParkingImage,
} = require('./upload');
const { singleImage } = require('./multer');

module.exports = {
  getSupabase,
  isStorageConfigured,
  getSpaceBucket,
  getPfpBucket,
  uploadProfileAvatar,
  deleteProfileAvatar,
  uploadParkingImage,
  deleteParkingImage,
  singleImage,
};
