const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'company' },
    companyName: { type: String, trim: true, maxlength: 120, default: 'IN PAINT & BUILD LTD' },
    tagline: { type: String, trim: true, maxlength: 160, default: 'From foundation to final color' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    email: { type: String, trim: true, maxlength: 160, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    aboutText: { type: String, trim: true, maxlength: 2000, default: '' },
    // Payment configuration shown to customers at checkout.
    acceptedPaymentMethods: {
      type: [{ type: String, enum: ['mobile money', 'bank transfer', 'card'] }],
      default: undefined,
    },
    mobileMoneyProvider: { type: String, trim: true, maxlength: 40, default: '' },
    mobileMoneyNumber: { type: String, trim: true, maxlength: 30, default: '' },
    bankName: { type: String, trim: true, maxlength: 80, default: '' },
    bankAccountName: { type: String, trim: true, maxlength: 80, default: '' },
    bankAccountNumber: { type: String, trim: true, maxlength: 40, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
