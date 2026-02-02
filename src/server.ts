import 'dotenv/config';
import app from './app';
import { logger } from './config/logger';

const { NODE_ENV, DEV_PORT, PROD_PORT } = process.env;
const PORT = NODE_ENV === 'development' ? DEV_PORT : PROD_PORT;

app.listen(Number(PORT), () => {
  logger.info(`Server running on port ${PORT}`);
});
