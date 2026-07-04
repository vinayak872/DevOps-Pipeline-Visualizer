require("dotenv").config();

const http = require("http");

const app = require("./app");
const connectDB = require("./config/db");
const logger = require("./services/logger");
const { initSocket } = require("./services/socketService");

const PORT = process.env.PORT || 5000;

const bootstrap = async () => {
  try {
    await connectDB();

    const server = http.createServer(app);
    initSocket(server);

    server.listen(PORT, () => {
      logger.info(`Backend listening on port ${PORT}`);
    });
  } catch (error) {
    logger.error(`Startup failed: ${error.message}`);
    process.exit(1);
  }
};

bootstrap();

