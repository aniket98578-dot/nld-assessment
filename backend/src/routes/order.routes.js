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

router.use(authenticate, authorizeRoles('ADMIN', 'USER'));

router.post(
  '/',
  authorizeAccess('CREATE'),
  validateRequest(validateCreateOrderPayload),
  orderController.createOrder
);

router.get(
  '/',
  authorizeAccess('VIEW', 'CREATE'),
  orderController.getOrders
);

router.post(
  '/:id/cancel',
  authorizeAccess('CREATE'),
  orderController.cancelOrder
);

module.exports = router;
