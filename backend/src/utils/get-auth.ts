import type { Request } from "express";
import { Types } from "mongoose";
import { AppError } from "../types/errors.js";

export interface AuthContext {
  userId: Types.ObjectId;
}

/** Return the authenticated user context attached by requireAuth. Throws 401 if absent. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) {
    throw AppError.unauthorized("Authentication required");
  }
  return req.auth;
}
