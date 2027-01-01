const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { uploadProductImage, uploadAvatarImage, uploadTeamImage } = require('../middleware/upload');
const {
  uploadProductImage: uploadProductImageHandler,
  uploadAvatar,
  uploadTeamPhoto,
} = require('../controllers/uploadController');

const router = express.Router();

function singleImage(multerInstance) {
  return (req, res, next) => {
    multerInstance.single('image')(req, res, (err) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5MB or smaller' : err.message || 'Upload failed';
        return res.status(400).json({ error: { message } });
      }
      next();
    });
  };
}

// Product photos: staff only (same roles that may create products).
router.post('/', auth, authorize('admin', 'technician'), singleImage(uploadProductImage), uploadProductImageHandler);
// Profile pictures: any signed-in user.
router.post('/avatar', auth, singleImage(uploadAvatarImage), uploadAvatar);
// Team member photos: admin only (same role that manages team members).
router.post('/team', auth, authorize('admin'), singleImage(uploadTeamImage), uploadTeamPhoto);

module.exports = router;
