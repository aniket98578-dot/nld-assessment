const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const { AppError } = require('../middleware/error.middleware');

const sanitizeUser = (user) => ({
  id: user.id,
  email: user.email,
  role: user.role,
  access: user.access,
  created_at: user.created_at,
});

/**
 * Registers a new user with hashed password and role-based access rules.
 * Access (VIEW | CREATE) applies only to USER role; ADMIN stores null.
 */
const registerUser = async ({ email, password, role, access }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    where: { email: normalizedEmail },
    attributes: ['id'],
  });

  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const resolvedAccess = role === 'USER' ? access || 'VIEW' : null;

  const user = await User.create({
    email: normalizedEmail,
    password_hash: passwordHash,
    role,
    access: resolvedAccess,
  });

  return sanitizeUser(user);
};

/**
 * Authenticates user credentials and issues a signed JWT token.
 */
const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!env.jwt.secret) {
    throw new AppError('JWT configuration is missing', 500);
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      access: user.access,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return {
    token,
    user: sanitizeUser(user),
  };
};

module.exports = {
  registerUser,
  loginUser,
};
