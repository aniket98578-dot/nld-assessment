const { AppError } = require('../middleware/error.middleware');

/**
 * Auth service skeleton.
 * Business logic (user registration, password hashing, login verification, JWT generation)
 * will be implemented in the next phase.
 */
const registerUser = async () => {
  throw new AppError('POST /auth/register is not implemented yet', 501);
};

const loginUser = async () => {
  throw new AppError('POST /auth/login is not implemented yet', 501);
};

module.exports = {
  registerUser,
  loginUser,
};
