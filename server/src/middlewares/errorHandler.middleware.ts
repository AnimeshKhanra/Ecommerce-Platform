
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ApiError } from "../utils/ApiError";
import { logger } from "../config/logger";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  // Expected application errors
  if (err instanceof ApiError) {
    const statusCode = err.statusCode;

    if (statusCode >= 500) {
      logger.error("Application server error", {
        method: req.method,
        path: req.path,
        statusCode,
        errorName: err.name,
      });

      return res.status(statusCode).json({
        status: "error",
        message: "Internal Server Error",
        errors: [],
      });
    }

    // The response-time middleware logs
    // the completed 4xx response.
    return res.status(statusCode).json({
      status: "error",
      message: err.message,
      errors: err.errors || [],
    });
  }

  // JWT errors
  if (
    err.name === "TokenExpiredError" ||
    err.name === "JsonWebTokenError" ||
    err.name === "NotBeforeError"
  ) {
    return res.status(401).json({
      status: "error",

      message:
        err.name === "TokenExpiredError"
          ? "Token expired"
          : "Invalid token",
    });
  }

  // Malformed JSON request
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    err.status === 400
  ) {
    return res.status(400).json({
      status: "error",
      message: "Invalid JSON request body",
    });
  }

  // Request body exceeds configured limit
  if (
    "status" in err &&
    err.status === 413
  ) {
    return res.status(413).json({
      status: "error",
      message: "Request body is too large",
    });
  }

  // Unexpected server errors
  logger.error("Unhandled server error", {
    method: req.method,
    path: req.path,
    statusCode: 500,
    errorName: err.name,

    ...(process.env.NODE_ENV === "development"
      ? {
          errorMessage: err.message,
          stack: err.stack,
        }
      : {}),
  });

  return res.status(500).json({
    status: "error",
    message: "Internal Server Error",
  });
};
