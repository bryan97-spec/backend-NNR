import 'dotenv/config';
import sequelize from '../config/sequelize';
import '../models';

const syncModels = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Database models synced successfully.');
  } catch (error) {
    console.error('Failed to sync database models.', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

syncModels();
