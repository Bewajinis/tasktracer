import type { Request, Response } from "express";
import { success } from "../utils/response.js";

/**
 * GET /api/health
 * Minimal health check using the agreed response envelope.
 * Phase 2 may extend `data` with a database connectivity detail.
 */
export function healthController(_req: Request, res: Response): void {
  res.status(200).json(
    success("Service is healthy", {
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    }),
  );
}
