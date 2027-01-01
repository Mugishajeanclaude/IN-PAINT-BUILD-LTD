const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { getSettings, getPublicSettings, updateSettings } = require('../controllers/settingsController');
const { settingsSchema } = require('../validations/admin');

const router = express.Router();

router.get('/public', getPublicSettings);
router.use(auth, authorize('admin'));
router.get('/', getSettings);
router.patch('/', validate(settingsSchema), updateSettings);

module.exports = router;
