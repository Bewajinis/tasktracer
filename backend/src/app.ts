import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { requireSameOrigin } from "./middleware/csrf.middleware.js";
import { notFoundHandler } from "./middleware/not-found.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";

// Augment Express Request with auth property (imported for side effects)
import "./types/express.js";

/** Assemble the Express application (no listening here). */
export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");

  // Security headers
  app.use(helmet());

  // CORS with an explicit, configurable frontend origin (credentials allowed for cookie auth)
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );

  // JSON body parsing
  app.use(express.json({ limit: "1mb" }));

  // Cookie parsing (required for HttpOnly auth cookies)
  app.use(cookieParser());

  // CSRF: reject state-changing requests whose Origin does not match the
  // configured frontend origin (safe methods are unaffected).
  app.use(requireSameOrigin);

  // Routes
  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);

  // Centralised 404 then centralised error handling (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
