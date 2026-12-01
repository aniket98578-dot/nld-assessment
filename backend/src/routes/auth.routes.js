const express = require('express');
const authController = require('../controllers/auth.controller');
const {
  validateRequest,
  validateRegisterPayload,
  validateLoginPayload,
} = require('../middleware/validate.middleware');

const router = express.Router();

router.post(
  '/register',
  validateRequest(validateRegisterPayload),
  authController.register
);

router.post(
  '/login',
  validateRequest(validateLoginPayload),
  authController.login
);

module.exports = router;
