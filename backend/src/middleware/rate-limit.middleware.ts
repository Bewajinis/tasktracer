import type { NextFunction, Request, Response } from "express";
import { AppError } from "../types/errors.js";

export interface RateLimitOptions {
  /** Length of the fixed window in milliseconds. */
  windowMs: number;
  /** Maximum requests allowed per key within one window. */
  max: number;
  /** Defaults to the request IP. */
  keyGenerator?: (req: Request) => string;
}

export interface RateLimiter {
  middleware: (req: Request, res: Response, next: NextFunction) => void;
  /** Drop all counters (used by tests). */
  reset: () => void;
}

/**
 * Small fixed-window in-memory rate limiter.
 *
 * Suitable for a single-process deployment; a distributed store would be
 * needed if the API runs on multiple instances. Entries are pruned on an
 * interval (unref'd so it never keeps the process alive) and each window
 * entry expires with its own deadline, so memory stays bounded.
 */
export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>();

  const prune = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, options.windowMs);
  prune.unref();

  function middleware(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const key = (options.keyGenerator ?? ((r: Request) => r.ip ?? "unknown"))(req);

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      next(AppError.tooManyRequests("Too many requests — try again later"));
      return;
    }

    next();
  }

  return {
    middleware,
    reset: () => hits.clear(),
  };
}
