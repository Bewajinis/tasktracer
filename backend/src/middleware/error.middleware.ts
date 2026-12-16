import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { failure } from "../utils/response.js";
import { AppError } from "../types/errors.js";

/**
 * Centralised error handler. Always returns the agreed response envelope
 * `{ status, message, data }` with optional `errors: []`.
 * Never logs or returns secrets or stack traces to clients.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  // Malformed JSON body rejected by express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json(failure("Invalid JSON body", [{ code: "INVALID_JSON" }]));
    return;
  }

  // Raw Zod errors that did not pass through validate()
  if (err instanceof ZodError) {
    res.status(400).json(
      failure(
        "Validation failed",
        err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      ),
    );
    return;
  }

  // Typed application errors carry their own status and detail
  if (err instanceof AppError) {
    const errors = err.errors !== undefined ? err.errors : [{ code: err.code }];
    res.status(err.statusCode).json(failure(err.message, errors));
    return;
  }

  // Unknown errors: log server-side, return a generic envelope
  const message = err instanceof Error ? err.message : String(err);
  console.error("Unhandled request error:", message);
  res.status(500).json(failure("Internal server error", [{ code: "INTERNAL_ERROR" }]));
}
