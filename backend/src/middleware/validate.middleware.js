const { AppError } = require('./error.middleware');

/**
 * Runs a request validation function and forwards structured 400 errors.
 * Validation functions return an array of error strings (empty if valid).
 */
const validateRequest = (validatorFn) => {
  return (req, res, next) => {
    const errors = validatorFn(req);

    if (Array.isArray(errors) && errors.length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }

    return next();
  };
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateRegisterPayload = (req) => {
  const errors = [];
  const { email, password, role, access } = req.body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('Valid email is required');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }
  if (!role || !['ADMIN', 'USER'].includes(role)) {
    errors.push('Role must be ADMIN or USER');
  }
  if (
    role === 'USER' &&
    access !== undefined &&
    !['VIEW', 'CREATE'].includes(access)
  ) {
    errors.push('Access for USER role must be VIEW or CREATE');
  }
  if (role === 'ADMIN' && access !== undefined && access !== null) {
    errors.push('Access is only applicable for USER role');
  }

  return errors;
};

const validateLoginPayload = (req) => {
  const errors = [];
  const { email, password } = req.body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('Valid email is required');
  }
  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  }

  return errors;
};

const validateCreateOrderPayload = (req) => {
  const errors = [];
  const { items } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    errors.push('Order must include at least one item');
    return errors;
  }

  items.forEach((item, index) => {
    if (!item || typeof item.sku !== 'string' || !item.sku.trim()) {
      errors.push(`items[${index}].sku is required`);
    }
    if (!Number.isInteger(item?.qty) || item.qty < 1) {
      errors.push(`items[${index}].qty must be a positive integer`);
    }
  });

  return errors;
};

module.exports = {
  validateRequest,
  validateRegisterPayload,
  validateLoginPayload,
  validateCreateOrderPayload,
};
