const { Op } = require('sequelize');
const { sequelize, Product } = require('../models');
const { AppError } = require('../middleware/error.middleware');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const escapeLikePattern = (input) => input.replace(/[%_\\]/g, '\\$&');

const formatProduct = (product) => ({
  id: product.id,
  name: product.name,
  sku: product.sku,
  stock_qty: product.stock_qty,
  price: Number(product.price),
  created_at: product.created_at,
});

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

  return {
    items: rows.map(formatProduct),
    page,
    limit,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / limit)),
  };
};

/**
 * Creates a new product (ADMIN only) with unique SKU validation.
 */
const createProduct = async ({ name, sku, stock_qty, price }) => {
  const normalizedName = name.trim();
  const normalizedSku = sku.trim().toUpperCase();

  const existing = await Product.findOne({
    where: { sku: normalizedSku },
    attributes: ['id'],
  });

  if (existing) {
    throw new AppError(`Product SKU "${normalizedSku}" already exists`, 409);
  }

  const product = await Product.create({
    name: normalizedName,
    sku: normalizedSku,
    stock_qty,
    price: Number(price).toFixed(2),
  });

  return formatProduct(product);
};

/**
 * Updates product details or stock_qty (ADMIN only) inside a row-locked
 * transaction so stock edits never race with concurrent orders.
 */
const updateProduct = async (rawProductId, payload) => {
  const productId = Number.parseInt(rawProductId, 10);
  if (
    !Number.isInteger(productId) ||
    productId < 1 ||
    String(productId) !== String(rawProductId).trim()
  ) {
    throw new AppError('Invalid product ID', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const product = await Product.findByPk(productId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const updates = {};
    if (payload.name !== undefined) {
      updates.name = payload.name.trim();
    }
    if (payload.stock_qty !== undefined) {
      updates.stock_qty = payload.stock_qty;
    }
    if (payload.price !== undefined) {
      updates.price = Number(payload.price).toFixed(2);
    }

    await product.update(updates, { transaction });
    return formatProduct(product);
  });
};

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
};
