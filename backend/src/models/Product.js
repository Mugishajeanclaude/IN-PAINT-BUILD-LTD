const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  shortDescription: { type: String, trim: true, maxlength: 500, default: '' },
  priceRwf: { type: Number, required: true, min: 0 },
  compareAtPriceRwf: { type: Number, min: 0, default: 0 }, // discounted strike-through price
  sku: { type: String, trim: true, maxlength: 80, default: '' },
  barcode: { type: String, trim: true, maxlength: 40, default: '' },
  tags: [{ type: String, trim: true, maxlength: 50 }],
  inStock: { type: Boolean, default: true },
  stockQty: { type: Number, min: 0, default: 0 },
  unit: { type: String, trim: true, default: "piece" }, // piece, liter, kg, roll, set, box
  images: [{ type: String, default: [] }], // URLs to stored images
  metaTitle: { type: String, trim: true, maxlength: 160, default: '' },
  metaDescription: { type: String, trim: true, maxlength: 300, default: '' },
  featured: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ["draft", "active", "archived"],
    default: "active",
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

productSchema.set("timestamps", true);

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ category: 1, status: 1 });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
