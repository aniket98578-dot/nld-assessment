/**
 * Custom operational application error carrying an HTTP status code.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Fallback middleware for unmatched API routes.
 */
const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const formatSequelizeErrorItem = (item) => {
  if (item.validatorKey === 'isEmail') {
    return 'Valid email address is required (e.g. name@example.com)';
  }
  return item.message;
};

const normalizeError = (err) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return new AppError('Invalid JSON request body', 400);
  }

  if (err.name === 'SequelizeValidationError' && Array.isArray(err.errors)) {
    const details = err.errors.map(formatSequelizeErrorItem);
    return new AppError('Validation failed', 400, details);
  }

  if (err.name === 'SequelizeUniqueConstraintError' && Array.isArray(err.errors)) {
    const field = err.errors[0]?.path || 'Resource';
    return new AppError(`${field} already exists`, 409);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return new AppError('Invalid reference to related resource', 400);
  }

  return err;
};

/**
 * Centralized Express error-handling middleware.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const message =
    normalized.isOperational || statusCode < 500
      ? normalized.message
      : 'Internal server error';

  const payload = {
    success: false,
    message,
  };

  if (normalized.details) {
    payload.details = normalized.details;
  }

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    payload.stack = normalized.stack;
  }

  res.status(statusCode).json(payload);
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
