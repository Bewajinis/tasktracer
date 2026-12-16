import type { Request, Response } from "express";
import { success } from "../utils/response.js";
import { getDatabaseStatus } from "../config/database.js";

/**
 * GET /api/health
 * Health check using the agreed response envelope.
 * `database` reports connectivity only — never credentials or internals.
 */
export function healthController(_req: Request, res: Response): void {
  res.status(200).json(
    success("Service is healthy", {
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database: getDatabaseStatus(),
    }),
  );
}
