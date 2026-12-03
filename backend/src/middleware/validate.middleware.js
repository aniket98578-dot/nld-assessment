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

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const MAX_PRICE = 99999999.99;
const MAX_STOCK_QTY = 2147483647;

const isValidEmail = (value) => {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  return (
    trimmed.length <= 255 &&
    !trimmed.includes('..') &&
    EMAIL_REGEX.test(trimmed)
  );
};

const validateRegisterPayload = (req) => {
  const errors = [];
  const { email, password, role, access } = req.body || {};

  if (!isValidEmail(email)) {
    errors.push('Valid email address is required (e.g. name@example.com)');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  } else if (password.length > 128) {
    errors.push('Password must not exceed 128 characters');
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

  if (!isValidEmail(email)) {
    errors.push('Valid email address is required (e.g. name@example.com)');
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
    if (!Number.isInteger(item?.qty) || item.qty < 1 || item.qty > MAX_STOCK_QTY) {
      errors.push(`items[${index}].qty must be a positive integer`);
    }
  });

  return errors;
};

const validateCreateProductPayload = (req) => {
  const errors = [];
  const { name, sku, stock_qty, price } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('Product name is required');
  } else if (name.trim().length > 255) {
    errors.push('Product name must be at most 255 characters');
  }

  if (!sku || typeof sku !== 'string' || !sku.trim()) {
    errors.push('Product SKU is required');
  } else if (sku.trim().length > 100) {
    errors.push('Product SKU must be at most 100 characters');
  }

  if (
    !Number.isInteger(stock_qty) ||
    stock_qty < 0 ||
    stock_qty > MAX_STOCK_QTY
  ) {
    errors.push('stock_qty must be a non-negative integer');
  }

  if (
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > MAX_PRICE
  ) {
    errors.push('price must be a non-negative number up to 99999999.99');
  }

  return errors;
};

const validateUpdateProductPayload = (req) => {
  const errors = [];
  const { name, stock_qty, price } = req.body || {};
  const hasAnyField =
    name !== undefined || stock_qty !== undefined || price !== undefined;

  if (!hasAnyField) {
    errors.push('At least one of name, stock_qty, or price must be provided');
    return errors;
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      errors.push('Product name cannot be empty');
    } else if (name.trim().length > 255) {
      errors.push('Product name must be at most 255 characters');
    }
  }

  if (
    stock_qty !== undefined &&
    (!Number.isInteger(stock_qty) || stock_qty < 0 || stock_qty > MAX_STOCK_QTY)
  ) {
    errors.push('stock_qty must be a non-negative integer');
  }

  if (
    price !== undefined &&
    (typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > MAX_PRICE)
  ) {
    errors.push('price must be a non-negative number up to 99999999.99');
  }

  return errors;
};

module.exports = {
  validateRequest,
  validateRegisterPayload,
  validateLoginPayload,
  validateCreateOrderPayload,
  validateCreateProductPayload,
  validateUpdateProductPayload,
};
