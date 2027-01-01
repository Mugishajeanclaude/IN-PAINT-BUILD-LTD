const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, trim: true, maxlength: 80 },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    shortBio: { type: String, trim: true, maxlength: 200, default: '' },
    fullBio: { type: String, trim: true, maxlength: 2000, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 160, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    photo: { type: String, trim: true, maxlength: 300, default: '' },
    sortOrder: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

teamMemberSchema.index({ sortOrder: 1, createdAt: 1 });

module.exports = mongoose.models.TeamMember || mongoose.model('TeamMember', teamMemberSchema);
