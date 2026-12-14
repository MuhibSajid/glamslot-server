import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { getAuth } from "./auth/auth.js";
import { stripeWebhook } from "./controllers/webhook.controller.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import serviceRoutes from "./routes/service.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import userRoutes from "./routes/user.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import statsRoutes from "./routes/stats.routes.js";
import uploadRoutes from "./routes/upload.routes.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  if (!env.isProd) app.use(morgan("dev"));

  app.get("/", (req, res) => res.json({ success: true, name: "GlamSlot API", status: "ok" }));
  app.get("/health", (req, res) => res.json({ ok: true }));

  // Stripe webhook needs the RAW body for signature verification -> before express.json()
  app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res, next) => {
    try {
      await connectDB();
      stripeWebhook(req, res);
    } catch (e) {
      next(e);
    }
  });

  // Make sure DB is connected for every other request (works on serverless too)
  app.use(async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (e) {
      next(e);
    }
  });

  // Better Auth handles /api/auth/* itself (must be before express.json())
  app.all("/api/auth/*splat", (req, res, next) => {
    try {
      return toNodeHandler(getAuth())(req, res);
    } catch (e) {
      next(e);
    }
  });

  app.use(express.json({ limit: "1mb" }));

  app.use("/api/services", serviceRoutes);
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/transactions", transactionRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/stats", statsRoutes);
  app.use("/api/upload", uploadRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;