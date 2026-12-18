import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "../types/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection for cookie-authenticated state-changing requests
 * (blueprint: mechanism confirmed against this implementation — frontend
 * must send same-origin requests; no token header is required).
 *
 * Browsers attach `Origin` to cross-origin requests and to same-origin
 * POST/PUT/PATCH/DELETE. Any request carrying an Origin that does not match
 * the configured frontend origin is rejected with 403. Requests without an
 * Origin (server-to-server clients, same-origin navigations) are allowed —
 * `SameSite` cookies and the explicit CORS origin remain the other layers.
 */
export function requireSameOrigin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  // No Origin: non-browser client or same-origin navigation (allowed).
  // Origin: "null" (sandboxed iframe / data URL) is treated as untrusted.
  if (origin === undefined) {
    next();
    return;
  }

  if (origin !== env.CORS_ORIGIN) {
    next(AppError.forbidden("Cross-origin request rejected"));
    return;
  }

  next();
}
