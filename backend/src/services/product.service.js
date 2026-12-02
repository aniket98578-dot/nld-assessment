const { Op } = require('sequelize');
const { Product } = require('../models');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const escapeLikePattern = (input) => input.replace(/[%_\\]/g, '\\$&');

/**
 * Lists products with optional name/SKU search and pagination.
 */
const listProducts = async (query = {}) => {
  const page = parsePositiveInt(query.page, DEFAULT_PAGE);
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const offset = (page - 1) * limit;
  const rawSearch = typeof query.search === 'string' ? query.search.trim() : '';

  const where = {};
  if (rawSearch) {
    const pattern = `%${escapeLikePattern(rawSearch)}%`;
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { sku: { [Op.like]: pattern } },
    ];
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    attributes: ['id', 'name', 'sku', 'stock_qty', 'price', 'created_at'],
    order: [['id', 'ASC']],
    limit,
    offset,
  });

  const items = rows.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    stock_qty: product.stock_qty,
    price: Number(product.price),
    created_at: product.created_at,
  }));

  return {
    items,
    page,
    limit,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / limit)),
  };
};

module.exports = {
  listProducts,
};
