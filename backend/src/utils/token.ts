import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";
import { AppError } from "../types/errors.js";

/** Claims carried in the short-lived access JWT. */
export interface AccessTokenPayload {
  /** User id (ObjectId string) — the only identity source. */
  sub: string;
}

/** Claims carried in the long-lived refresh JWT. */
export interface RefreshTokenPayload {
  /** User id (ObjectId string). */
  sub: string;
  /** Session id (ObjectId string) — binds the token to one session row. */
  sid: string;
}

function accessKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_ACCESS_SECRET);
}

function refreshKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_REFRESH_SECRET);
}

/** Identity claims must carry a MongoDB ObjectId (blueprint: sub validated as ObjectId). */
const OBJECT_ID = /^[0-9a-f]{24}$/i;

/** Sign a short-lived access token for the given user. */
export async function signAccessToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(env.ACCESS_TOKEN_TTL)
    .sign(accessKey());
}

/** Sign a long-lived refresh token bound to one session. */
export async function signRefreshToken(userId: string, sessionId: string): Promise<string> {
  return new SignJWT({ sub: userId, sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(env.REFRESH_TOKEN_TTL)
    .sign(refreshKey());
}

/**
 * Verify an access token and return its payload.
 * Throws AppError(401) for missing, tampered, malformed or expired tokens.
 */
export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, accessKey());

    const sub = payload.sub;
    if (typeof sub !== "string" || !OBJECT_ID.test(sub)) {
      throw AppError.unauthorized("Invalid access token");
    }

    return { sub };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized("Invalid or expired access token");
  }
}

/**
 * Verify a refresh token and return its payload.
 * Throws AppError(401) for missing, tampered, malformed or expired tokens.
 */
export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, refreshKey());

    const sub = payload.sub;
    const sid = payload.sid;
    if (
      typeof sub !== "string" ||
      typeof sid !== "string" ||
      !OBJECT_ID.test(sub) ||
      !OBJECT_ID.test(sid)
    ) {
      throw AppError.unauthorized("Invalid refresh token");
    }

    return { sub, sid };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.unauthorized("Invalid or expired refresh token");
  }
}
