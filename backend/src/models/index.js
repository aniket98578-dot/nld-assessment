const { Sequelize } = require('sequelize');
const env = require('../config/env');
const dbConfigs = require('../config/database');

const currentConfig = dbConfigs[env.nodeEnv] || dbConfigs.development;

const sequelize = new Sequelize(
  currentConfig.database,
  currentConfig.username,
  currentConfig.password,
  currentConfig
);

const db = {
  sequelize,
  Sequelize,
  User: require('./user.model')(sequelize),
  Product: require('./product.model')(sequelize),
  Order: require('./order.model')(sequelize),
  OrderItem: require('./orderItem.model')(sequelize),
};

Object.keys(db).forEach((modelName) => {
  if (db[modelName] && typeof db[modelName].associate === 'function') {
    db[modelName].associate(db);
  }
});

module.exports = db;
