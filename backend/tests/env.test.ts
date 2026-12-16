import { describe, expect, it } from "vitest";
import { envSchema } from "../src/config/env.js";

const validUri = "mongodb://127.0.0.1:27017/tasktracer";

describe("environment configuration validation", () => {
  it("accepts a fully valid configuration", () => {
    const result = envSchema.safeParse({
      NODE_ENV: "production",
      PORT: "5000",
      CORS_ORIGIN: "https://app.example.com",
      MONGODB_URI: validUri,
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
    const result = envSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "MONGODB_URI")).toBe(true);
    }
  });

  it("rejects an empty MONGODB_URI", () => {
    const result = envSchema.safeParse({ MONGODB_URI: "" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "MONGODB_URI")).toBe(true);
    }
  });

  it("rejects an out-of-range PORT", () => {
    const result = envSchema.safeParse({ MONGODB_URI: validUri, PORT: "70000" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "PORT")).toBe(true);
    }
  });

  it("rejects an unknown NODE_ENV value", () => {
    const result = envSchema.safeParse({ MONGODB_URI: validUri, NODE_ENV: "staging" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "NODE_ENV")).toBe(true);
    }
  });

  it("applies safe defaults when optional values are omitted", () => {
    const result = envSchema.safeParse({ MONGODB_URI: validUri });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe("development");
      expect(result.data.PORT).toBe(4000);
      expect(result.data.CORS_ORIGIN).toBe("http://localhost:5173");
    }
  });
});
