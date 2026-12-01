const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./error.middleware');

/**
 * Verifies the Bearer JWT token and attaches decoded user context to req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is required', 401));
  }

  if (!env.jwt.secret) {
    return next(new AppError('JWT configuration is missing', 500));
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = decoded;
    return next();
  } catch (error) {
    return next(new AppError('Invalid or expired authentication token', 401));
  }
};

module.exports = {
  authenticate,
};
