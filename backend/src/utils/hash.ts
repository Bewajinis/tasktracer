import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";

/**
 * Hash a password with Argon2id (the default algorithm).
 * Includes automatic salt generation and OWASP-recommended parameters.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/**
 * Verify a password against an Argon2id hash.
 * Returns false (never throws) for malformed or mismatched hashes.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/**
 * Hash a verification / reset token with SHA-256 for database storage.
 * The raw token is only ever sent to the user — never persisted.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Generate a cryptographically secure random token (32 bytes, URL-safe base64).
 * Used for email verification, phone verification and password-reset links.
 */
export function generateSecureToken(): string {
  return randomBytes(32).toString("base64url");
}
