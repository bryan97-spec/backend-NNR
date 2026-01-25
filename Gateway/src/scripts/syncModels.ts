import 'dotenv/config';
import sequelize from '../config/sequelize';
import '../models/database';

const syncModels = async (): Promise<void> => {
  const shouldForce = process.env.SEQUELIZE_SYNC_FORCE === 'true';
  const shouldAlter = process.env.SEQUELIZE_SYNC_ALTER !== 'false';
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: shouldAlter, force: shouldForce });
    console.log(
      `Database models synced successfully. (alter=${shouldAlter}, force=${shouldForce})`
    );
  } catch (error) {
    console.error('Failed to sync database models.', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

syncModels();