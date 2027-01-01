const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');

module.exports = function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Invalid data';
    details = Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    status = 409;
    message = 'An account with that email already exists';
    details = undefined;
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
    details = undefined;
  } else if (status === 500 && env !== 'development') {
    message = 'Internal server error';
    details = undefined;
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    error: { message, ...(details ? { details } : {}) },
  });
};
