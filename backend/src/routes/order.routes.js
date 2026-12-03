const express = require('express');
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  authorizeRoles,
  authorizeAccess,
} = require('../middleware/rbac.middleware');
const {
  validateRequest,
  validateCreateOrderPayload,
} = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('USER'),
  authorizeAccess('CREATE'),
  validateRequest(validateCreateOrderPayload),
  orderController.createOrder
);

router.get(
  '/',
  authorizeRoles('ADMIN', 'USER'),
  authorizeAccess('VIEW', 'CREATE'),
  orderController.getOrders
);

router.post(
  '/:id/cancel',
  authorizeRoles('ADMIN', 'USER'),
  authorizeAccess('CREATE'),
  orderController.cancelOrder
);

module.exports = router;
