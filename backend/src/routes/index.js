const express = require('express');
const { sequelize } = require('../models');
const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const orderRoutes = require('./order.routes');

const router = express.Router();

router.get('/health', async (req, res) => {
  let database = 'disconnected';
  try {
    await sequelize.authenticate();
    database = 'connected';
  } catch (error) {
    const reason = error.message || error.parent?.code || error.name;
    database = `error: ${reason}`;
  }

  res.status(200).json({
    success: true,
    status: 'ok',
    database,
  });
});

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);

module.exports = router;
