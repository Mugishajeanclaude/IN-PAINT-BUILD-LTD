const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { rateLimit } = require('express-rate-limit');

// Own limiter instance so public inquiry submissions don't share the
// auth login/register bucket.
const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many enquiries. Please try again later.' } },
});
const {
  createInquiry,
  listMyInquiries,
  listInquiries,
  updateInquiry,
  deleteMyInquiry,
  deleteInquiry,
} = require('../controllers/inquiryController');
const { createInquirySchema, updateInquirySchema } = require('../validations/inquiry');

const router = express.Router();

router.post('/', inquiryLimiter, validate(createInquirySchema), createInquiry);
router.get('/mine', auth, listMyInquiries);
router.delete('/mine/:id', auth, deleteMyInquiry);

router.use(auth, authorize('admin'));
router.get('/', listInquiries);
router.patch('/:id', validate(updateInquirySchema), updateInquiry);
router.delete('/:id', deleteInquiry);

module.exports = router;
