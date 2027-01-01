const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { COOKIE_NAME } = require('../utils/cookies');
const { jwtSecret } = require('../config/env');

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return (req.cookies && req.cookies[COOKIE_NAME]) || '';
}

module.exports = async function auth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw new ApiError(401, 'Authentication required');
    if (!jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch {
      throw new ApiError(401, 'Invalid or expired session');
    }

    const user = await User.findById(payload.sub);
    if (!user) throw new ApiError(401, 'Account not found');
    if (user.status !== 'active') throw new ApiError(403, 'Account is inactive');

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
