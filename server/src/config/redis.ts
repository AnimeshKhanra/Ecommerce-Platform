import Redis, { type RedisOptions } from "ioredis";
import { logger } from "./logger";

const isTestEnvironment =
  process.env.NODE_ENV === "test";

const redisUrl = process.env.REDIS_URL;

const useTLS =
  process.env.REDIS_TLS === "true" ||
  redisUrl?.startsWith("rediss://") === true;

const redisOptions: RedisOptions = {
  // Authentication
  username: process.env.REDIS_USERNAME || undefined,
  password: process.env.REDIS_PASSWORD || undefined,

  // Connection timeouts
  connectTimeout: 5000,
  commandTimeout: 2000,

  // Fail quickly instead of retrying indefinitely
  maxRetriesPerRequest: 1,

  // Do not queue cache commands while disconnected
  enableOfflineQueue: false,

  enableReadyCheck: true,

  // Do not connect automatically during tests
  lazyConnect: isTestEnvironment,

  // Reconnection strategy
  retryStrategy: isTestEnvironment
    ? () => null
    : (times) => Math.min(times * 200, 5000),

  // Enable encrypted connections for AWS
  ...(useTLS
    ? {
      tls: {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true,
      },
    }
    : {}),
};

const redis = redisUrl
  ? new Redis(redisUrl, redisOptions)
  : new Redis({
    ...redisOptions,
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT || 6379),
  });

redis.on("connect", () => {
  logger.info("Redis connection established");
});

// redis.on("ready", () => {
//   logger.info("Redis is ready");
// });


redis.on("ready", () => {
  logger.info("Redis is ready", {
    redisStatus: redis.status,
  });
});

redis.on("error", (error) => {
  logger.error("Redis connection error", {
    errorMessage: error.message,
    redisStatus: redis.status,
  });
});

redis.on("reconnecting", (delay: number) => {
  logger.warn("Redis reconnecting", {
    delayMs: delay,
  });
});

redis.on("end", () => {
  logger.info("Redis connection closed");
});

export default redis;