import { describe, expect, it } from "vitest";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../src/utils/hash.js";

describe("password hashing", () => {
  it("hashes a password into an Argon2id string", async () => {
    const hash = await hashPassword("correct horse battery staple");

    expect(hash).toMatch(/^\$argon2id\$/);
  });

  it("produces a different hash each time (unique salt)", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");

    expect(a).not.toBe(b);
  });

  it("verifies the correct password", async () => {
    const hash = await hashPassword("s3cure-P@ss!");

    await expect(verifyPassword("s3cure-P@ss!", hash)).resolves.toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("s3cure-P@ss!");

    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("returns false (does not throw) for a malformed hash", async () => {
    await expect(verifyPassword("anything", "not-a-valid-hash")).resolves.toBe(false);
  });

  it("returns false for an empty hash string", async () => {
    await expect(verifyPassword("anything", "")).resolves.toBe(false);
  });
});

describe("token hashing", () => {
  it("produces a stable SHA-256 hex digest", () => {
    const hash1 = hashToken("my-verification-token");
    const hash2 = hashToken("my-verification-token");

    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produces different hashes for different tokens", () => {
    expect(hashToken("token-a")).not.toBe(hashToken("token-b"));
  });

  it("never returns the input", () => {
    const input = "raw-token-value";
    expect(hashToken(input)).not.toBe(input);
  });
});

describe("secure token generation", () => {
  it("returns a URL-safe base64 string of sufficient length", () => {
    const token = generateSecureToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeGreaterThanOrEqual(43); // 32 bytes → base64url
  });

  it("produces unique tokens", () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generateSecureToken()));

    expect(tokens.size).toBe(100);
  });
});
