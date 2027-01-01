const Inquiry = require('../models/Inquiry');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function assertValidId(id) {
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, 'Invalid inquiry identifier');
}

const createInquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, service, message } = req.body;
  const inquiry = await Inquiry.create({ name, email, phone, service, message });
  res.status(201).json({ inquiry });
});

// Enquiries sent from the contact form using the signed-in user's email.
const listMyInquiries = asyncHandler(async (req, res) => {
  const inquiries = await Inquiry.find({
    email: String(req.user.email).toLowerCase(),
    // Enquiries the customer deleted stay in admin history, hidden from them.
    deletedByCustomer: { $ne: true },
  })
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ inquiries });
});

const listInquiries = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ['new', 'read', 'closed'].includes(status)) filter.status = status;

  const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ inquiries });
});

const updateInquiry = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) throw new ApiError(404, 'Inquiry not found');

  inquiry.status = req.body.status;
  await inquiry.save();
  res.json({ inquiry });
});

// Customers "delete" enquiries sent from their own account email by hiding
// them from their own view; the record stays in admin history until an
// admin deletes it permanently.
const deleteMyInquiry = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry || inquiry.deletedByCustomer) throw new ApiError(404, 'Inquiry not found');
  if (String(inquiry.email).toLowerCase() !== String(req.user.email).toLowerCase()) {
    throw new ApiError(403, 'You do not have access to this enquiry');
  }
  inquiry.deletedByCustomer = true;
  await inquiry.save();
  res.json({ message: 'Enquiry deleted' });
});

const deleteInquiry = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) throw new ApiError(404, 'Inquiry not found');

  await inquiry.deleteOne();
  res.json({ message: 'Inquiry deleted' });
});

module.exports = { createInquiry, listMyInquiries, listInquiries, updateInquiry, deleteMyInquiry, deleteInquiry };
