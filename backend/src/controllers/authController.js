const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { setAuthCookie, clearAuthCookie } = require('../utils/cookies');
const { jwtSecret, jwtExpiresIn, googleClientId, appUrl } = require('../config/env');

const RESET_TTL_MS = 30 * 60 * 1000;
const googleClient = googleClientId ? new OAuth2Client(googleClientId) : null;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  });
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, 'An account with that email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  // Public registration always creates a customer account; privileged roles are
  // created only by an administrator.
  const user = await User.create({ name, email, passwordHash, phone, role: 'customer' });
  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: user.toPublic() });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.status !== 'active') throw new ApiError(403, 'Account is inactive');

  setAuthCookie(res, signToken(user));
  res.json({ user: user.toPublic() });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out' });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  const { name, phone, avatar, currentPassword, password } = req.body;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) {
    const cleanAvatar = String(avatar || '').trim();
    if (cleanAvatar && !cleanAvatar.startsWith('/uploads/avatars/') && !/^https?:\/\//i.test(cleanAvatar)) {
      throw new ApiError(400, 'Invalid profile picture');
    }
    user.avatar = cleanAvatar;
  }

  if (password) {
    const matches = await user.comparePassword(currentPassword || '');
    if (!matches) throw new ApiError(400, 'Current password is incorrect');
    user.passwordHash = await bcrypt.hash(password, 12);
  }

  await user.save();
  res.json({ user: user.toPublic() });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordResetTokenHash');
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    const link = `${appUrl}/reset-password?token=${rawToken}`;
    try {
      await sendPasswordResetEmail(user.email, link);
    } catch (err) {
      console.error('Password reset email failed:', err.message);
    }
  }
  // Same response either way so accounts cannot be enumerated by email.
  res.json({ message: 'If an account exists for that email, a password reset link has been sent.' });
});

const resetPassword = asyncHandler(async (req, res) => {
  const hashed = hashToken(String(req.body.token || ''));
  const user = await User.findOne({ passwordResetTokenHash: hashed }).select('+passwordResetTokenHash');
  if (!user || !user.passwordResetExpires || user.passwordResetExpires.getTime() < Date.now()) {
    throw new ApiError(400, 'This password reset link is invalid or has expired. Please request a new one.');
  }
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.passwordResetTokenHash = '';
  user.passwordResetExpires = null;
  await user.save();
  res.json({ message: 'Password updated. You can now sign in.' });
});

const googleLogin = asyncHandler(async (req, res) => {
  if (!googleClient) throw new ApiError(503, 'Google sign-in is not configured on the server');
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: req.body.credential, audience: googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'Invalid Google credential');
  }
  if (!payload?.email || !(payload.email_verified === true || payload.email_verified === 'true')) {
    throw new ApiError(401, 'Google email could not be verified');
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12),
      phone: '',
      avatar: payload.picture || '',
      role: 'customer',
    });
  }
  if (user.status !== 'active') throw new ApiError(403, 'Account is inactive');

  setAuthCookie(res, signToken(user));
  res.json({ user: user.toPublic() });
});

module.exports = { register, login, logout, me, updateProfile, forgotPassword, resetPassword, googleLogin };