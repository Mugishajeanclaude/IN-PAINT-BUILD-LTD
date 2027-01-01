const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid user identifier');
}

async function assertNotLastActiveAdmin(user, changes) {
  if (user.role !== 'admin' || user.status !== 'active') return;
  const nextRole = changes.role !== undefined ? changes.role : user.role;
  const nextStatus = changes.status !== undefined ? changes.status : user.status;
  if (nextRole === 'admin' && nextStatus === 'active') return;

  const otherActiveAdmins = await User.countDocuments({
    role: 'admin',
    status: 'active',
    _id: { $ne: user._id },
  });
  if (otherActiveAdmins === 0) {
    throw new ApiError(409, 'The last active administrator cannot be demoted or deactivated');
  }
}

const listUsers = asyncHandler(async (req, res) => {
  const { role, status, q } = req.query;
  const filter = {};
  if (role && ['admin', 'technician', 'customer'].includes(role)) filter.role = role;
  if (status && ['active', 'inactive'].includes(status)) filter.status = status;
  if (q && String(q).trim()) {
    const pattern = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ users: users.map((u) => u.toPublic()) });
});

const getUser = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ user: user.toPublic() });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, status } = req.body;
  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, 'An account with that email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, phone, role, status });
  res.status(201).json({ user: user.toPublic() });
});

const updateUser = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const user = await User.findById(req.params.id).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found');

  if (user._id.toString() === req.user._id.toString()) {
    if (req.body.status === 'inactive') {
      throw new ApiError(400, 'You cannot deactivate your own account');
    }
    if (req.body.role && req.body.role !== user.role) {
      throw new ApiError(400, 'You cannot change your own role');
    }
  }

  await assertNotLastActiveAdmin(user, req.body);

  const { name, email, phone, role, status, password } = req.body;
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (role !== undefined) user.role = role;
  if (status !== undefined) user.status = status;
  if (password) user.passwordHash = await bcrypt.hash(password, 12);

  await user.save();
  res.json({ user: user.toPublic() });
});

const deleteUser = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  await assertNotLastActiveAdmin(user, { status: 'inactive' });

  await user.deleteOne();
  res.json({ message: 'User deleted' });
});

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
