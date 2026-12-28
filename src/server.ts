import 'dotenv/config';
import createApp from './app';
import { logger } from './config/logger';
import { redisClient } from './config/redis';

const { NODE_ENV, DEV_PORT, PROD_PORT } = process.env;
const PORT = NODE_ENV === 'development' ? DEV_PORT : PROD_PORT;

async function start() {
  const app = await createApp();
  await redisClient.connect();
  app.listen(Number(PORT), () => {
    logger.info(`Server running on port ${PORT}`);
  });
}

start().catch((error) => {
  logger.error('Failed to start server', error);
  if (redisClient.isOpen) redisClient.destroy();
  process.exitCode = 1;
});
