const crypto = require('crypto');
const { Op } = require('sequelize');
const { sequelize, Order, OrderItem, Product, User } = require('../models');
const { AppError } = require('../middleware/error.middleware');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const ALLOWED_ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED'];

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
};

const parseFilterDate = (value, isEndOfDay) => {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  const trimmed = value.trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const parsed = isDateOnly
    ? new Date(`${trimmed}T${isEndOfDay ? '23:59:59.999' : '00:00:00.000'}`)
    : new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid date filter: ${trimmed}`, 400);
  }
  return parsed;
};

const generateOrderNumber = () => {
  const timestamp = Date.now();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${timestamp}-${suffix}`;
};

const formatOrderSummary = (order, itemCount) => ({
  id: order.id,
  order_number: order.order_number,
  status: order.status,
  total_amount: Number(order.total_amount),
  item_count: Number(itemCount),
  customer_email: order.user ? order.user.email : null,
  created_at: order.created_at,
});

/**
 * Creates an order atomically inside a Sequelize transaction using pessimistic
 * row locks (SELECT ... FOR UPDATE) in deterministic SKU order to prevent
 * deadlocks and ensure stock_qty never goes negative under concurrency.
 */
const createOrder = async (currentUser, payload) => {
  const qtyBySku = new Map();
  for (const item of payload.items) {
    const sku = item.sku.trim();
    qtyBySku.set(sku, (qtyBySku.get(sku) || 0) + item.qty);
  }



  const sortedSkus = Array.from(qtyBySku.keys()).sort();

  return sequelize.transaction(async (transaction) => {
    const products = await Product.findAll({
      where: { sku: { [Op.in]: sortedSkus } },
      order: [['sku', 'ASC']],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    const productBySku = new Map(products.map((p) => [p.sku, p]));

    for (const sku of sortedSkus) {
      if (!productBySku.has(sku)) {
        throw new AppError(`Product not found for SKU: ${sku}`, 404);
      }
    }

    let totalCents = 0;
    let totalItemCount = 0;
    const orderItemsToCreate = [];

    for (const sku of sortedSkus) {
      const product = productBySku.get(sku);
      const requestedQty = qtyBySku.get(sku);

      if (product.stock_qty < requestedQty) {
        throw new AppError(
          `Insufficient stock for ${product.sku} (available: ${product.stock_qty}, requested: ${requestedQty})`,
          409
        );
      }

      const [updatedCount] = await Product.update(
        {
          stock_qty: sequelize.literal(`stock_qty - ${Number(requestedQty)}`),
        },
        {
          where: {
            id: product.id,
            stock_qty: { [Op.gte]: requestedQty },
          },
          transaction,
        }
      );

      if (updatedCount === 0) {
        throw new AppError(
          `Insufficient stock for ${product.sku}`,
          409
        );
      }

      const unitPriceCents = Math.round(Number(product.price) * 100);
      totalCents += unitPriceCents * requestedQty;
      totalItemCount += requestedQty;

      orderItemsToCreate.push({
        product_id: product.id,
        quantity: requestedQty,
        unit_price: Number(product.price).toFixed(2),
      });
    }

    const totalAmount = (totalCents / 100).toFixed(2);
    const order = await Order.create(
      {
        user_id: currentUser.id,
        order_number: generateOrderNumber(),
        status: 'CONFIRMED',
        total_amount: totalAmount,
      },
      { transaction }
    );

    await OrderItem.bulkCreate(
      orderItemsToCreate.map((item) => ({
        ...item,
        order_id: order.id,
      })),
      { transaction }
    );

    return formatOrderSummary(order, totalItemCount);
  });
};

/**
 * Lists orders belonging to the authenticated user with status/date filters,
 * pagination, created_at DESC sorting, and total item count per order.
 */
const getOrders = async (currentUser, query = {}) => {
  const page = parsePositiveInt(query.page, DEFAULT_PAGE);
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const offset = (page - 1) * limit;

  const isAdmin = currentUser.role === 'ADMIN';
  const where = isAdmin ? {} : { user_id: currentUser.id };

  if (typeof query.status === 'string' && query.status.trim()) {
    const status = query.status.trim().toUpperCase();
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Allowed: ${ALLOWED_ORDER_STATUSES.join(', ')}`,
        400
      );
    }
    where.status = status;
  }

  const fromDate = parseFilterDate(query.from, false);
  const toDate = parseFilterDate(query.to, true);

  if (fromDate && toDate && fromDate > toDate) {
    throw new AppError('"from" date cannot be later than "to" date', 400);
  }

  if (fromDate || toDate) {
    where.created_at = {};
    if (fromDate) {
      where.created_at[Op.gte] = fromDate;
    }
    if (toDate) {
      where.created_at[Op.lte] = toDate;
    }
  }

  const { count, rows } = await Order.findAndCountAll({
    where,
    ...(isAdmin
      ? {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['email'],
          },
        ],
      }
      : {}),
    attributes: [
      'id',
      'order_number',
      'status',
      'total_amount',
      'created_at',
      [
        sequelize.literal(
          '(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items AS oi WHERE oi.order_id = Order.id)'
        ),
        'item_count',
      ],
    ],
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
    ],
    limit,
    offset,
  });

  const items = rows.map((row) =>
    formatOrderSummary(row, row.get('item_count'))
  );

  return {
    items,
    page,
    limit,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / limit)),
  };
};

/**
 * Cancels an eligible (PENDING or CONFIRMED) order inside a transaction,
 * locking the order and product rows and restoring stock quantities.
 */
const cancelOrder = async (currentUser, rawOrderId) => {
  const orderId = Number.parseInt(rawOrderId, 10);
  if (!Number.isInteger(orderId) || orderId < 1 || String(orderId) !== String(rawOrderId).trim()) {
    throw new AppError('Invalid order ID', 400);
  }

  return sequelize.transaction(async (transaction) => {
    const order = await Order.findByPk(orderId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (currentUser.role !== 'ADMIN' && order.user_id !== currentUser.id) {
      throw new AppError('Forbidden: you cannot cancel another user\'s order', 403);
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new AppError(
        `Only PENDING or CONFIRMED orders can be cancelled (current status: ${order.status})`,
        400
      );
    }

    const orderItems = await OrderItem.findAll({
      where: { order_id: order.id },
      order: [['product_id', 'ASC']],
      transaction,
    });

    const productIds = orderItems.map((item) => item.product_id);
    if (productIds.length > 0) {
      await Product.findAll({
        where: { id: { [Op.in]: productIds } },
        order: [['id', 'ASC']],
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
    }

    let totalItemCount = 0;
    for (const item of orderItems) {
      totalItemCount += item.quantity;
      await Product.update(
        {
          stock_qty: sequelize.literal(`stock_qty + ${Number(item.quantity)}`),
        },
        {
          where: { id: item.product_id },
          transaction,
        }
      );
    }

    await order.update({ status: 'CANCELLED' }, { transaction });

    return formatOrderSummary(order, totalItemCount);
  });
};

module.exports = {
  createOrder,
  getOrders,
  cancelOrder,
};
