const multer = require('multer');
const { AppError } = require('../common/errors');
const { MAX_BYTES, ALLOWED_MIME } = require('./upload');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const mime = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      cb(
        new AppError(
          'VALIDATION_ERROR',
          'Use a JPEG, PNG, WebP, or HEIC image.',
          400,
        ),
      );
      return;
    }
    cb(null, true);
  },
});

function singleImage(fieldName = 'image') {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof AppError) {
        next(err);
        return;
      }
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          next(
            new AppError(
              'VALIDATION_ERROR',
              'Image must be 8MB or smaller.',
              400,
            ),
          );
          return;
        }
        next(new AppError('VALIDATION_ERROR', err.message, 400));
        return;
      }
      next(err);
    });
  };
}

module.exports = {
  singleImage,
};
