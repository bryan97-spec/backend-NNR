import 'dotenv/config';
import app from './app';
import sequelize from './config/sequelize';

const PORT = process.env.PORT || 3000;

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to database', error);
    process.exit(1);
  }
};

startServer();
