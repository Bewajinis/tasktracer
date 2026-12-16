import type { NextFunction, Request, Response } from "express";
import { failure } from "../utils/response.js";

/** Centralised 404 handler for unmatched routes. */
export function notFoundHandler(_req: Request, res: Response, _next: NextFunction): void {
  res.status(404).json(failure("Resource not found"));
}
