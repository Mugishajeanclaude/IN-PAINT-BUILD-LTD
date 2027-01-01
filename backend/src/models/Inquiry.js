const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['new', 'read', 'closed'],
      default: 'new',
    },
    // Customer deleted ("removed") this enquiry: hidden from the customer
    // only. The record stays for admin history until an admin deletes it.
    deletedByCustomer: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

inquirySchema.index({ createdAt: -1 });
inquirySchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.models.Inquiry || mongoose.model('Inquiry', inquirySchema);
