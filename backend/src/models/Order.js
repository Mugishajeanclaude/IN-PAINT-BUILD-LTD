const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true, trim: true },
    priceRwf: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalRwf: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    details: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
      phone: { type: String, trim: true, maxlength: 30, default: '' },
      // Composed from the structured fields below (shown in order views);
      // older orders only have this string.
      address: { type: String, trim: true, maxlength: 600, default: '' },
      province: { type: String, trim: true, maxlength: 50, default: '' },
      district: { type: String, trim: true, maxlength: 50, default: '' },
      sector: { type: String, trim: true, maxlength: 60, default: '' },
      cell: { type: String, trim: true, maxlength: 60, default: '' },
      street: { type: String, trim: true, maxlength: 100, default: '' },
      deliveryNotes: { type: String, trim: true, maxlength: 200, default: '' },
    },
    paymentMethod: {
      type: String,
      enum: ['mobile money', 'bank transfer', 'card'],
      default: 'mobile money',
    },
    // Customer deleted ("removed") this order: hidden from the customer only.
    // The record stays for admin history until an admin deletes it for good.
    deletedByCustomer: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.models.Order || mongoose.model('Order', orderSchema);
