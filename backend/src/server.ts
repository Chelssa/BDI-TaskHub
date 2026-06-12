import app from './app';
import prisma from './config/db';
import logger from './utils/logger';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.name} - ${err.message}\nStack: ${err.stack}`);
  process.exit(1);
});

async function main() {
  try {
    // Test database connection
    await prisma.$connect();
    logger.info('Database connection established successfully.');

    const server = app.listen(PORT, () => {
      logger.info(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });

    // Handle unhandled rejections
    process.on('unhandledRejection', (err: any) => {
      logger.error(`Unhandled Rejection: ${err?.name || 'Error'} - ${err?.message || err}`);
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (error: any) {
    logger.error(`Failed to start server: ${error?.message || error}`);
    process.exit(1);
  }
}

main();
