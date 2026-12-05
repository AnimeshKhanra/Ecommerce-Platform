import { Router } from "express";

import {
  register,
  login,
  refreshAccessToken,
  logout,
} from "../controllers/auth.controller";

import {
  authMiddleware,
} from "../middlewares/auth.middleware";

import {
  csrfProtection,
} from "../middlewares/csrf.middleware";

import {
  validateBody,
} from "../middlewares/validateBody";

import {
  loginSchema,
  registerSchema,
} from "../schemas/auth.schema";

import {
  authLimiter,
  refreshLimiter,
} from "../middlewares/rateLimit.middleware";

const router = Router();

// Register
router.route("/register").post(
  authLimiter,
  validateBody(registerSchema),
  register
);

// Login
router.route("/login").post(
  csrfProtection,
  authLimiter,
  validateBody(loginSchema),
  login
);

// Refresh access token
router.route("/refresh-token").post(
  csrfProtection,
  refreshLimiter,
  refreshAccessToken
);

// Logout
router.route("/logout").post(
  csrfProtection,
  logout
);

export default router;
