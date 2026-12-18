import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { verifyAccessToken } from "../utils/token.js";
import { UserModel } from "../models/user.model.js";
import { AppError } from "../types/errors.js";
import { env } from "../config/env.js";

/** Verify the access token from the HttpOnly cookie, load the user,
 * enforce active account status, and attach req.auth. */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[env.ACCESS_COOKIE_NAME];
  if (!token) {
    throw AppError.unauthorized("Missing access token");
  }

  const payload = await verifyAccessToken(token);
  const userId = new Types.ObjectId(payload.sub);

  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw AppError.unauthorized("Unknown user");
  }

  if (user.accountStatus !== "active") {
    throw AppError.forbidden("Account deactivated");
  }

  req.auth = { userId };
  next();
}
