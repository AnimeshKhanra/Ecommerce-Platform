
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";

import prisma from "./config/prisma";

import { requestLogger } from "./middlewares/requestLogger";
import { responseTimeLogger } from "./middlewares/responseTime";
import { errorHandler } from "./middlewares/errorHandler.middleware";

import { stripeWebhookHandler } from "./webhooks/stripe.webhook";

// Routers
import authRouter from "./routes/auth.routes";
import adminRouter from "./routes/admin.routes";
import productRouter from "./routes/product.routes";
import categoryRouter from "./routes/category.routes";
import imageRouter from "./routes/upload.routes";
import cartRoutes from "./routes/cart.routes";
import checkoutRoutes from "./routes/checkout.routes";
import paymentRoutes from "./routes/payment.routes";
import orderRoutes from "./routes/order.routes";
import reviewRoutes from "./routes/review.routes";
import homeRoutes from "./routes/home.routes";

const app = express();

// Disable Express identification header
app.disable("x-powered-by");

// Enable only when deployed behind a trusted proxy
if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = (
  process.env.CORS_ORIGIN || ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header:
      // Stripe webhooks, server requests and health checks
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },

    credentials: true,
  })
);

// Response compression
app.use(compression());

// Request logging
if (process.env.NODE_ENV === "development") {
  app.use(requestLogger);
}

app.use(responseTimeLogger);

/*
  STRIPE WEBHOOK ROUTE
  Must remain before express.json()
*/

app.post(
  "/api/v1/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookHandler
);

// Request body parsers
app.use(express.json({ limit: "16kb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "16kb",
  })
);

app.use(cookieParser());

// Static assets
app.use(express.static("public"));

// Liveness health check
app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Readiness check
app.get("/api/v1/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ready",
    });
  } catch {
    res.status(503).json({
      status: "not_ready",
    });
  }
});

// API routers
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/categories", categoryRouter);
app.use("/api/v1/upload", imageRouter);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/checkout", checkoutRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/home", homeRoutes);

// Global error middleware
app.use(errorHandler);

export default app;
