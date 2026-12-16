import type { NextFunction, Request, Response } from "express";
import { AppError } from "../types/errors.js";

/** Centralised 404 handler — delegates to the centralised error handler. */
export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound());
}
