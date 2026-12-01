const { AppError } = require('./error.middleware');

/**
 * Restricts route access to users matching one of the allowed roles (ADMIN, USER).
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient role permissions', 403));
    }

    return next();
  };
};

/**
 * Restricts USER role actions based on granted access level (VIEW, CREATE).
 * ADMIN role bypasses the USER-specific access check.
 */
const authorizeAccess = (...allowedAccessLevels) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (req.user.role === 'ADMIN') {
      return next();
    }

    if (
      req.user.role === 'USER' &&
      allowedAccessLevels.includes(req.user.access)
    ) {
      return next();
    }

    return next(new AppError('Forbidden: insufficient access permission', 403));
  };
};

module.exports = {
  authorizeRoles,
  authorizeAccess,
};
