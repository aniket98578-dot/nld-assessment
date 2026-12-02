'use strict';

const SAMPLE_PRODUCTS = [
  {
    name: 'Heavy-Duty Shipping Carton (Large)',
    sku: 'SKU001',
    stock_qty: 120,
    price: 12.5,
  },
  {
    name: 'Industrial Pallet Wrap Roll',
    sku: 'SKU002',
    stock_qty: 85,
    price: 24.0,
  },
  {
    name: 'Thermal Barcode Label Roll (1000ct)',
    sku: 'SKU003',
    stock_qty: 200,
    price: 18.75,
  },
  {
    name: 'Euro Standard Wooden Pallet',
    sku: 'SKU004',
    stock_qty: 40,
    price: 38.0,
  },
  {
    name: 'Reinforced Packing Tape (6-Pack)',
    sku: 'SKU005',
    stock_qty: 150,
    price: 14.99,
  },
  {
    name: 'Bubble Cushioning Roll (50m)',
    sku: 'SKU006',
    stock_qty: 60,
    price: 29.5,
  },
  {
    name: 'Corrugated Mailer Box (Medium)',
    sku: 'SKU007',
    stock_qty: 95,
    price: 8.25,
  },
  {
    name: 'Handheld Barcode Scanner',
    sku: 'SKU008',
    stock_qty: 18,
    price: 149.0,
  },
  {
    name: 'Digital Parcel Scale (50kg)',
    sku: 'SKU009',
    stock_qty: 12,
    price: 185.0,
  },
  {
    name: 'Polypropylene Strapping Kit',
    sku: 'SKU010',
    stock_qty: 30,
    price: 64.0,
  },
  {
    name: 'Fragile Handling Sticker Roll',
    sku: 'SKU011',
    stock_qty: 300,
    price: 6.5,
  },
  {
    name: 'Weatherproof Shipping Pouch (100ct)',
    sku: 'SKU012',
    stock_qty: 75,
    price: 16.0,
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const skus = SAMPLE_PRODUCTS.map((item) => item.sku);
    const [existingRows] = await queryInterface.sequelize.query(
      'SELECT sku FROM products WHERE sku IN (:skus)',
      { replacements: { skus } }
    );

    const existingSkus = new Set(existingRows.map((row) => row.sku));
    const now = new Date();
    const toInsert = SAMPLE_PRODUCTS.filter(
      (item) => !existingSkus.has(item.sku)
    ).map((item) => ({
      ...item,
      created_at: now,
    }));

    if (toInsert.length > 0) {
      await queryInterface.bulkInsert('products', toInsert);
    }
  },

  async down(queryInterface) {
    const skus = SAMPLE_PRODUCTS.map((item) => item.sku);
    await queryInterface.bulkDelete('products', { sku: skus });
  },
};
