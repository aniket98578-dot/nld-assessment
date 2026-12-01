const { AppError } = require('../middleware/error.middleware');

/**
 * Order service skeleton.
 * Transactional order creation (row locking / atomic stock deduction),
 * filtered listing with item counts, and transactional cancellation
 * will be implemented in the next phase.
 */
const createOrder = async () => {
  throw new AppError('POST /orders is not implemented yet', 501);
};

const getOrders = async () => {
  throw new AppError('GET /orders is not implemented yet', 501);
};

const cancelOrder = async () => {
  throw new AppError('POST /orders/:id/cancel is not implemented yet', 501);
};

module.exports = {
  createOrder,
  getOrders,
  cancelOrder,
};
