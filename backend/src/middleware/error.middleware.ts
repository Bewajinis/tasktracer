import type { NextFunction, Request, Response } from "express";
import { failure } from "../utils/response.js";

/**
 * Centralised error handler. Always returns the agreed response envelope.
 * Never logs or returns secrets or stack traces to clients.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  // Malformed JSON body rejected by express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json(failure("Invalid JSON body"));
    return;
  }

  const message = err instanceof Error ? err.message : String(err);
  console.error("Unhandled request error:", message);

  res.status(500).json(failure("Internal server error"));
}
