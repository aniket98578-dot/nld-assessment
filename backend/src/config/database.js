const env = require('./env');

const baseConfig = {
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  define: {
    underscored: true,
    freezeTableName: true,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};

module.exports = {
  development: {
    ...baseConfig,
    dialectOptions: {
      allowPublicKeyRetrieval: true,
    },
    logging: false,
  },
  test: {
    ...baseConfig,
    dialectOptions: {
      allowPublicKeyRetrieval: true,
    },
    logging: false,
  },
  production: {
    ...baseConfig,
    logging: false,
  },
};
