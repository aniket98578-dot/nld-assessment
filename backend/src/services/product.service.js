const { AppError } = require('../middleware/error.middleware');

/**
 * Product service skeleton.
 * Product listing, real-time search, and pagination will be implemented in the next phase.
 */
const listProducts = async () => {
  throw new AppError('GET /products is not implemented yet', 501);
};

module.exports = {
  listProducts,
};
