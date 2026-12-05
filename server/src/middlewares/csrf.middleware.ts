
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ApiError } from "../utils/ApiError";

export const csrfProtection = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const allowedOrigins = (
    process.env.CORS_ORIGIN || ""
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const origin = req.get("Origin");

  if (allowedOrigins.length === 0) {
    return next(
      new ApiError(
        500,
        "Authentication configuration error"
      )
    );
  }

  if (!origin || !allowedOrigins.includes(origin)) {
    return next(
      new ApiError(
        403,
        "Untrusted request origin"
      )
    );
  }

  next();
};
