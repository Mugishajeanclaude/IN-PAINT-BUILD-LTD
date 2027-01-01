const mongoose = require('mongoose');
const TeamMember = require('../models/TeamMember');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid team member identifier');
}

function cleanPhoto(photo) {
  const clean = String(photo || '').trim();
  if (clean && !clean.startsWith('/uploads/team/') && !/^https?:\/\//i.test(clean)) {
    throw new ApiError(400, 'Invalid team photo');
  }
  return clean;
}

function readFields(body) {
  const fields = {};
  if (body.name !== undefined) fields.name = String(body.name).trim();
  if (body.role !== undefined) fields.role = String(body.role).trim();
  if (body.bio !== undefined) fields.bio = String(body.bio || '').trim();
  if (body.shortBio !== undefined) fields.shortBio = String(body.shortBio || '').trim();
  if (body.fullBio !== undefined) fields.fullBio = String(body.fullBio || '').trim();
  if (body.email !== undefined) {
    fields.email = String(body.email || '').trim().toLowerCase();
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      throw new ApiError(400, 'Enter a valid email or leave it empty');
    }
  }
  if (body.phone !== undefined) fields.phone = String(body.phone || '').trim();
  if (body.photo !== undefined) fields.photo = cleanPhoto(body.photo);
  if (body.sortOrder !== undefined) fields.sortOrder = Math.max(0, Number(body.sortOrder) || 0);
  return fields;
}

const listTeamMembers = asyncHandler(async (req, res) => {
  const members = await TeamMember.find({})
    .sort({ sortOrder: 1, createdAt: 1 })
    .limit(200);
  res.json({ members });
});

const createTeamMember = asyncHandler(async (req, res) => {
  const fields = readFields(req.body || {});
  if (!fields.name) throw new ApiError(400, 'Name is required');
  if (!fields.role) throw new ApiError(400, 'Role/title is required');
  const member = await TeamMember.create(fields);
  res.status(201).json({ member });
});

const updateTeamMember = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const member = await TeamMember.findById(req.params.id);
  if (!member) throw new ApiError(404, 'Team member not found');

  const fields = readFields(req.body || {});
  if (fields.name !== undefined && !fields.name) throw new ApiError(400, 'Name is required');
  if (fields.role !== undefined && !fields.role) throw new ApiError(400, 'Role/title is required');
  Object.assign(member, fields);

  await member.save();
  res.json({ member });
});

const deleteTeamMember = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const member = await TeamMember.findById(req.params.id);
  if (!member) throw new ApiError(404, 'Team member not found');
  await member.deleteOne();
  res.json({ message: 'Team member deleted' });
});

module.exports = { listTeamMembers, createTeamMember, updateTeamMember, deleteTeamMember };
