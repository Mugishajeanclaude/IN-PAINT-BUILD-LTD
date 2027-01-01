const { env, jwtExpiresIn } = require('../config/env');

const COOKIE_NAME = 'inpaint_token';

function parseCookies(req, res, next) {
  const header = req.headers.cookie || '';
  req.cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) req.cookies[key] = decodeURIComponent(value);
  }
  next();
}

function cookieMaxAgeMs() {
  const match = /^(\d+)([smhd])$/.exec(jwtExpiresIn);
  if (!match) return 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * multipliers[unit];
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env === 'production' ? 'none' : 'lax',
    secure: env === 'production',
    maxAge: cookieMaxAgeMs(),
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: env === 'production' ? 'none' : 'lax',
    secure: env === 'production',
    path: '/',
  });
}

module.exports = { COOKIE_NAME, parseCookies, setAuthCookie, clearAuthCookie };
