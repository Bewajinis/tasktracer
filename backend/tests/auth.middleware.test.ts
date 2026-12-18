import express from "express";
import cookieParser from "cookie-parser";
import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { requireAuth } from "../src/middleware/auth.middleware.js";
import { AppError } from "../src/types/errors.js";

const { mockVerifyAccessToken, mockLean } = vi.hoisted(() => ({
  mockVerifyAccessToken: vi.fn(),
  mockLean: vi.fn(),
}));

vi.mock("../src/utils/token.js", () => ({
  verifyAccessToken: mockVerifyAccessToken,
}));

vi.mock("../src/models/user.model.js", () => ({
  UserModel: {
    findById: vi.fn(() => ({ lean: mockLean })),
  },
}));

function buildApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.get(
    "/protected",
    requireAuth,
    (_req, res) => {
      res.json({ status: "success", message: "ok" });
    },
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        status: "error",
        message: err.message,
        errors: err.errors ? [{ code: err.code }] : [{ code: err.code }],
      });
      return;
    }
    res.status(500).json({ status: "error", message: "Internal server error" });
  });

  return app;
}

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("requireAuth middleware", () => {
  it("returns 401 when no access token cookie is present", async () => {
    const res = await request(buildApp()).get("/protected");

    expect(res.status).toBe(401);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Missing access token");
    expect(mockVerifyAccessToken).not.toHaveBeenCalled();
  });

  it("returns 401 when the access token is invalid", async () => {
    mockVerifyAccessToken.mockRejectedValue(
      AppError.unauthorized("Invalid or expired access token"),
    );

    const res = await request(buildApp())
      .get("/protected")
      .set("Cookie", ["tt_access=invalid.token.here"]);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid or expired access token");
  });

  it("returns 401 when the user does not exist", async () => {
    mockVerifyAccessToken.mockResolvedValue({ sub: "000000000000000000000000" });
    mockLean.mockResolvedValue(null);

    const res = await request(buildApp())
      .get("/protected")
      .set("Cookie", ["tt_access=valid.token"]);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Unknown user");
  });

  it("returns 403 when the account is deactivated", async () => {
    mockVerifyAccessToken.mockResolvedValue({ sub: "000000000000000000000001" });
    mockLean.mockResolvedValue({
      _id: "000000000000000000000001",
      accountStatus: "deactivated",
    });

    const res = await request(buildApp())
      .get("/protected")
      .set("Cookie", ["tt_access=valid.token"]);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Account deactivated");
  });

  it("attaches req.auth and calls next for an active user", async () => {
    const userId = "000000000000000000000002";
    mockVerifyAccessToken.mockResolvedValue({ sub: userId });
    mockLean.mockResolvedValue({
      _id: userId,
      accountStatus: "active",
    });

    let capturedAuth: { userId: import("mongoose").Types.ObjectId } | undefined;
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use(
      requireAuth,
      (req, res) => {
        capturedAuth = req.auth;
        res.json({ status: "success", message: "ok" });
      },
    );

    const res = await request(app)
      .get("/")
      .set("Cookie", ["tt_access=valid.token"]);

    expect(res.status).toBe(200);
    expect(capturedAuth?.userId.toString()).toBe(userId);
  });
});
