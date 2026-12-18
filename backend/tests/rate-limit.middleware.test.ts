import express from "express";
import { describe, expect, it } from "vitest";
import request from "supertest";
import { createRateLimiter } from "../src/middleware/rate-limit.middleware.js";
import { errorHandler } from "../src/middleware/error.middleware.js";

function buildApp(limiter: ReturnType<typeof createRateLimiter>): express.Express {
  const app = express();
  app.use(express.json());
  app.post("/limited", limiter.middleware, (_req, res) => {
    res.status(200).json({ status: "success", message: "ok" });
  });
  app.use(errorHandler);
  return app;
}

describe("createRateLimiter", () => {
  it("allows requests up to the configured maximum", async () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 3 });

    for (let i = 0; i < 3; i++) {
      const res = await request(buildApp(limiter)).post("/limited");
      expect(res.status).toBe(200);
    }
  });

  it("returns a 429 envelope with Retry-After once the limit is exceeded", async () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });

    await request(buildApp(limiter)).post("/limited");
    await request(buildApp(limiter)).post("/limited");
    const res = await request(buildApp(limiter)).post("/limited");

    expect(res.status).toBe(429);
    expect(res.body.status).toBe("error");
    expect(res.body.errors?.[0]).toEqual({ code: "RATE_LIMITED" });
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("reset() clears all counters", async () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
    const app = buildApp(limiter);

    await request(app).post("/limited");
    const blocked = await request(app).post("/limited");

    expect(blocked.status).toBe(429);
    expect(limiter.reset()).toBeUndefined();

    const afterReset = await request(app).post("/limited");
    expect(afterReset.status).toBe(200);
  });

  it("counts each key independently", async () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 1,
      keyGenerator: (req) => String(req.headers["x-client-id"] ?? "unknown"),
    });

    const first = await request(buildApp(limiter))
      .post("/limited")
      .set("X-Client-Id", "client-a");
    const other = await request(buildApp(limiter))
      .post("/limited")
      .set("X-Client-Id", "client-b");

    expect(first.status).toBe(200);
    expect(other.status).toBe(200);

    const again = await request(buildApp(limiter))
      .post("/limited")
      .set("X-Client-Id", "client-a");
    expect(again.status).toBe(429);
  });
});
