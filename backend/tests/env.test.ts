import { describe, expect, it } from "vitest";
import { envSchema } from "../src/config/env.js";

const validUri = "mongodb://127.0.0.1:27017/tasktracer";

const baseAuth = {
  JWT_ACCESS_SECRET: "a".repeat(48),
  JWT_REFRESH_SECRET: "b".repeat(48),
};

describe("environment configuration validation", () => {
  it("accepts a fully valid configuration", () => {
    const result = envSchema.safeParse({
      NODE_ENV: "production",
      PORT: "5000",
      CORS_ORIGIN: "https://app.example.com",
      MONGODB_URI: validUri,
      ...baseAuth,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe("production");
      expect(result.data.PORT).toBe(5000);
      expect(result.data.CORS_ORIGIN).toBe("https://app.example.com");
      expect(result.data.MONGODB_URI).toBe(validUri);
    }
  });

  it("requires MONGODB_URI", () => {
    const result = envSchema.safeParse({ ...baseAuth });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "MONGODB_URI")).toBe(true);
    }
  });

  it("rejects an empty MONGODB_URI", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: "" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "MONGODB_URI")).toBe(true);
    }
  });

  it("rejects an out-of-range PORT", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: validUri, PORT: "70000" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "PORT")).toBe(true);
    }
  });

  it("rejects an unknown NODE_ENV value", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: validUri, NODE_ENV: "staging" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "NODE_ENV")).toBe(true);
    }
  });

  it("applies safe defaults when optional values are omitted", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: validUri });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe("development");
      expect(result.data.PORT).toBe(4000);
      expect(result.data.CORS_ORIGIN).toBe("http://localhost:5173");
      expect(result.data.ACCESS_TOKEN_TTL).toBe("15m");
      expect(result.data.REFRESH_TOKEN_TTL).toBe("30d");
      expect(result.data.ACCESS_COOKIE_NAME).toBe("tt_access");
      expect(result.data.REFRESH_COOKIE_NAME).toBe("tt_refresh");
      expect(result.data.AUTH_COOKIE_PATH).toBe("/api/auth");
      expect(result.data.AUTH_COOKIE_SECURE).toBe(false);
      expect(result.data.AUTH_COOKIE_SAMESITE).toBe("lax");
    }
  });

  it("requires JWT_ACCESS_SECRET and JWT_REFRESH_SECRET", () => {
    const result = envSchema.safeParse({ MONGODB_URI: validUri });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0]);
      expect(paths).toContain("JWT_ACCESS_SECRET");
      expect(paths).toContain("JWT_REFRESH_SECRET");
    }
  });

  it("rejects secrets shorter than 32 characters", () => {
    const result = envSchema.safeParse({
      ...baseAuth,
      JWT_ACCESS_SECRET: "too-short",
      MONGODB_URI: validUri,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "JWT_ACCESS_SECRET")).toBe(true);
    }
  });

  it("rejects identical access and refresh secrets", () => {
    const shared = "c".repeat(48);
    const result = envSchema.safeParse({
      JWT_ACCESS_SECRET: shared,
      JWT_REFRESH_SECRET: shared,
      MONGODB_URI: validUri,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "JWT_REFRESH_SECRET")).toBe(true);
    }
  });

  it("rejects malformed TTL values", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: validUri, ACCESS_TOKEN_TTL: "15 minutes" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "ACCESS_TOKEN_TTL")).toBe(true);
    }
  });

  it("rejects SameSite=none without a secure cookie", () => {
    const result = envSchema.safeParse({
      ...baseAuth,
      MONGODB_URI: validUri,
      AUTH_COOKIE_SAMESITE: "none",
      AUTH_COOKIE_SECURE: "false",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "AUTH_COOKIE_SECURE")).toBe(true);
    }
  });

  it("parses AUTH_COOKIE_SECURE into a boolean", () => {
    const result = envSchema.safeParse({ ...baseAuth, MONGODB_URI: validUri, AUTH_COOKIE_SECURE: "true" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.AUTH_COOKIE_SECURE).toBe(true);
    }
  });
});
