import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { performance } from "node:perf_hooks";
import { logger } from "../config/logger";

export const responseTimeLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const start = performance.now();

  res.once("finish", () => {
    const duration = performance.now() - start;

    const metadata = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      responseTimeMs: Number(duration.toFixed(2)),
    };

    // Reduce routine health-check log volume
    const isHealthCheck =
      req.path === "/api/v1/health" ||
      req.path === "/api/v1/ready";

    if (res.statusCode >= 500) {
      logger.error("HTTP request failed", metadata);
    } else if (res.statusCode >= 400) {
      logger.warn("HTTP client error", metadata);
    } else if (isHealthCheck) {
      logger.debug("Health check completed", metadata);
    } else {
      logger.info("HTTP request completed", metadata);
    }
  });

  next();
};
