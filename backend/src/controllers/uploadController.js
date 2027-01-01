const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Image file is required');
  res.status(201).json({
    url: `/uploads/products/${req.file.filename}`,
    filename: req.file.filename,
    originalName: req.file.originalname,
  });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Image file is required');
  res.status(201).json({
    url: `/uploads/avatars/${req.file.filename}`,
    filename: req.file.filename,
    originalName: req.file.originalname,
  });
});

const uploadTeamPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Image file is required');
  res.status(201).json({
    url: `/uploads/team/${req.file.filename}`,
    filename: req.file.filename,
    originalName: req.file.originalname,
  });
});

module.exports = { uploadProductImage, uploadAvatar, uploadTeamPhoto };
