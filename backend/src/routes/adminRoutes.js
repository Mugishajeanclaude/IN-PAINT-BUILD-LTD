const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { summary } = require('../controllers/adminController');

const router = express.Router();

router.use(auth, authorize('admin'));
router.get('/summary', summary);

module.exports = router;
