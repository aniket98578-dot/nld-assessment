const env = require('./config/env');
const app = require('./app');
const { sequelize } = require('./models');

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('MySQL database connection established successfully.');
  } catch (error) {
    const reason = error.message || error.parent?.code || error.name;
    console.warn(
      `Warning: Unable to connect to MySQL database (${reason}).`
    );
  }

  app.listen(env.port, () => {
    console.log(`Server listening on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer();
