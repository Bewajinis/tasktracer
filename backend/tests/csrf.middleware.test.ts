import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

/**
 * CSRF protection is the Origin check mounted in app.ts (see
 * src/middleware/csrf.middleware.ts). Safe methods are never restricted;
 * state-changing requests must carry the configured frontend Origin or none.
 */
describe("CSRF (same-origin) protection", () => {
  it("allows safe methods even when a foreign Origin is present", async () => {
    const res = await request(createApp())
      .get("/api/health")
      .set("Origin", "https://evil.example");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
  });

  it("rejects a state-changing request from a different origin", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", "https://evil.example")
      .send({ email: "ada@example.com", password: "Password123" });

    expect(res.status).toBe(403);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Cross-origin request rejected");
  });

  it("rejects an opaque \"null\" origin", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", "null")
      .send({ email: "ada@example.com", password: "Password123" });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Cross-origin request rejected");
  });

  it("rejects an Origin on a different port of the same host", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", "http://localhost:9999")
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Cross-origin request rejected");
  });

  it("allows same-origin state-changing requests through to validation", async () => {
    const res = await request(createApp())
      .post("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("allows requests without an Origin (non-browser clients)", async () => {
    const res = await request(createApp()).post("/api/auth/login").send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });
});
