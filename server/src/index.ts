import dotenv from "dotenv";

dotenv.config();

import { createServer } from "node:http";

import app from "./app";
import { logger } from "./config/logger";
import prisma from "./config/prisma";
import redis from "./config/redis";

const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || "0.0.0.0";

const SHUTDOWN_TIMEOUT = 25000;

const server = createServer(app);

let isShuttingDown = false;

// Graceful shutdown
async function shutdown(
  reason: string,
  exitCode = 0
) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  logger.info("Server shutdown initiated", {
    reason,
  });

  const forceShutdown = setTimeout(() => {
    logger.error("Graceful shutdown timed out");

    server.closeAllConnections();

    redis.disconnect();

    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  try {
    // Stop accepting new HTTP requests
    if (server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });

      logger.info("HTTP server closed");
    }

    // Disconnect Redis
    redis.disconnect();

    logger.info("Redis connection closed");

    // Disconnect PostgreSQL
    await prisma.$disconnect();

    logger.info("Database connection closed");
    logger.info("Graceful shutdown completed");

    process.exitCode = exitCode;
  } catch (error) {
    logger.error("Graceful shutdown failed", {
      error:
        error instanceof Error
          ? error.message
          : String(error),
    });

    process.exitCode = 1;
  } finally {
    clearTimeout(forceShutdown);
  }
}

// Container termination signal
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// Local development termination signal
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

// HTTP server errors
server.on("error", (error) => {
  logger.error("HTTP server error", {
    message: error.message,
  });

  void shutdown("HTTP_SERVER_ERROR", 1);
});

// Start application
async function startServer() {
  try {
    await prisma.$connect();

    if (isShuttingDown) {
      await prisma.$disconnect();
      return;
    }

    logger.info("Database connected successfully");

    server.listen(PORT, HOST, () => {
      logger.info("Server started successfully", {
        host: HOST,
        port: PORT,
        environment:
          process.env.NODE_ENV || "development",
      });
    });
  } catch (error) {
    logger.error("Server startup failed", {
      error:
        error instanceof Error
          ? error.message
          : String(error),
    });

    await shutdown("STARTUP_FAILURE", 1);
  }
}

void startServer();
