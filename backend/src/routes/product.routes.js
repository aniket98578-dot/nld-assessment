const express = require('express');
const productController = require('../controllers/product.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  authorizeRoles,
  authorizeAccess,
} = require('../middleware/rbac.middleware');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorizeRoles('ADMIN', 'USER'),
  authorizeAccess('VIEW', 'CREATE'),
  productController.getProducts
);

module.exports = router;
