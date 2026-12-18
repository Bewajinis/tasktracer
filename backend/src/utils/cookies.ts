import type { Response } from "express";
import { env } from "../config/env.js";

/** Convert a validated TTL string ("15m", "2h", "30d") to milliseconds for cookie maxAge. */
function ttlToMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) return 0;

  const value = Number(match[1]);
  const unit = match[2] ?? "";

  const multipliers: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };

  return value * (multipliers[unit] ?? 0);
}

/** Shared cookie options for both auth cookies (HttpOnly, configurable secure/SameSite). */
function authCookieOptions() {
  return {
    httpOnly: true,
    secure: env.AUTH_COOKIE_SECURE,
    sameSite: env.AUTH_COOKIE_SAMESITE,
    path: env.AUTH_COOKIE_PATH,
  } as const;
}

/** Set both auth cookies (access + refresh) with their respective lifetimes. */
export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const base = authCookieOptions();

  res.cookie(env.ACCESS_COOKIE_NAME, accessToken, {
    ...base,
    maxAge: ttlToMs(env.ACCESS_TOKEN_TTL),
  });

  res.cookie(env.REFRESH_COOKIE_NAME, refreshToken, {
    ...base,
    maxAge: ttlToMs(env.REFRESH_TOKEN_TTL),
  });
}

/** Clear both auth cookies (used on logout / session revocation). */
export function clearAuthCookies(res: Response): void {
  const base = authCookieOptions();

  res.clearCookie(env.ACCESS_COOKIE_NAME, base);
  res.clearCookie(env.REFRESH_COOKIE_NAME, base);
}
