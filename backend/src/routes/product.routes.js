const express = require('express');
const productController = require('../controllers/product.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  authorizeRoles,
  authorizeAccess,
} = require('../middleware/rbac.middleware');
const {
  validateRequest,
  validateCreateProductPayload,
  validateUpdateProductPayload,
} = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('ADMIN', 'USER'),
  authorizeAccess('VIEW', 'CREATE'),
  productController.getProducts
);

router.post(
  '/',
  authorizeRoles('ADMIN'),
  validateRequest(validateCreateProductPayload),
  productController.createProduct
);

router.patch(
  '/:id',
  authorizeRoles('ADMIN'),
  validateRequest(validateUpdateProductPayload),
  productController.updateProduct
);

module.exports = router;
