const app             = require('./app');
const { sequelize }   = require('./models');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully');

    const shouldSync =
      process.env.NODE_ENV === 'development' ||
      String(process.env.DB_SYNC).toLowerCase() === 'true';

    if (shouldSync) {
      await sequelize.sync();
      console.log('Database models synchronized');
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
