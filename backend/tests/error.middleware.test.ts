import express from "express";
import { describe, expect, it } from "vitest";
import request from "supertest";
import { errorHandler } from "../src/middleware/error.middleware.js";
import { notFoundHandler } from "../src/middleware/not-found.middleware.js";
import { AppError } from "../src/types/errors.js";

function buildApp(): express.Express {
  const app = express();
  app.use(express.json());

  app.get("/app-error", (_req, _res, next) => {
    next(AppError.forbidden("No access"));
  });

  app.get("/validation-error", (_req, _res, next) => {
    next(AppError.validation([{ path: "email", message: "Invalid" }]));
  });

  app.get("/boom", () => {
    throw new Error("secret internal detail");
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("centralised error handling", () => {
  it("maps AppError to its own status and envelope errors", async () => {
    const res = await request(buildApp()).get("/app-error");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      status: "error",
      message: "No access",
      errors: [{ code: "FORBIDDEN" }],
    });
  });

  it("returns validation details in the errors array", async () => {
    const res = await request(buildApp()).get("/validation-error");

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.errors).toEqual([{ path: "email", message: "Invalid" }]);
  });

  it("maps unknown errors to a generic 500 without leaking details", async () => {
    const res = await request(buildApp()).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Internal server error");
    expect(JSON.stringify(res.body)).not.toContain("secret internal detail");
  });

  it("returns a 404 envelope through the shared error path", async () => {
    const res = await request(buildApp()).get("/missing-route");

    expect(res.status).toBe(404);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Resource not found");
    expect(res.body.errors).toEqual([{ code: "NOT_FOUND" }]);
  });
});
