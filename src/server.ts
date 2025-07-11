import "dotenv/config";
import app from "./app";
import { logger } from "./config/logger";

const PORT = process.env.PORT || 4050;

app.listen(Number(PORT), () => {
  logger.info(`Server running on port ${PORT}`);
});
