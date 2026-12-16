import express from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.routes.js";
import { notFoundHandler } from "./middleware/not-found.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";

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

  // Routes
  app.use("/api/health", healthRouter);

  // Centralised 404 then centralised error handling (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
