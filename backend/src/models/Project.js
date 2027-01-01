const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'cancelled'],
    default: 'pending',
  },
  role: { type: String, enum: ['admin', 'technician', 'customer'], default: 'customer' },
  published: { type: Boolean, default: false }, // shown in the public project gallery when true
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  clientName: { type: String, trim: true, maxlength: 160, default: '' },
  clientEmail: { type: String, trim: true, maxlength: 160, default: '' },
  clientPhone: { type: String, trim: true, maxlength: 40, default: '' },
  projectType: { type: String, trim: true, maxlength: 100, default: '' },
  estimatedStart: { type: Date, default: null },
  actualStart: { type: Date, default: null },
  estimatedCompletion: { type: Date, default: null },
  actualCompletion: { type: Date, default: null },
  budgetRWF: { type: Number, min: 0, default: 0 },
  actualRWF: { type: Number, min: 0, default: 0 },
  materials: [
    {
      name: { type: String, trim: true, maxlength: 200 },
      quantity: { type: Number, min: 0, default: 0 },
      unit: { type: String, trim: true, default: '' },
    },
  ],
  notes: { type: String, trim: true, maxlength: 500, default: '' },
  photos: [{ type: String, default: [] }], // URLs
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

projectSchema.set('timestamps', true);

module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema);
