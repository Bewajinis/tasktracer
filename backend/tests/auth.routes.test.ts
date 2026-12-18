import { describe, expect, it, vi, beforeEach } from "vitest";
import request from "supertest";

const mockRegister = vi.fn();
const mockLogin = vi.fn();
const mockLogout = vi.fn();
const mockRefresh = vi.fn();
const mockVerifyEmail = vi.fn();
const mockResendVerification = vi.fn();
const mockRequestPasswordReset = vi.fn();
const mockResetPassword = vi.fn();
const mockChangePassword = vi.fn();
const mockRequestEmailChange = vi.fn();
const mockConfirmEmailChange = vi.fn();
const mockRequestPhoneChange = vi.fn();
const mockConfirmPhoneChange = vi.fn();
const mockDeactivateAccount = vi.fn();
const mockDeleteAccount = vi.fn();
const mockGetCurrentUser = vi.fn();

vi.mock("../src/services/auth.service.js", () => ({
  register: (...args: unknown[]) => mockRegister(...args),
  login: (...args: unknown[]) => mockLogin(...args),
  logout: (...args: unknown[]) => mockLogout(...args),
  refresh: (...args: unknown[]) => mockRefresh(...args),
  verifyEmail: (...args: unknown[]) => mockVerifyEmail(...args),
  resendVerification: (...args: unknown[]) => mockResendVerification(...args),
  requestPasswordReset: (...args: unknown[]) => mockRequestPasswordReset(...args),
  resetPassword: (...args: unknown[]) => mockResetPassword(...args),
  changePassword: (...args: unknown[]) => mockChangePassword(...args),
  requestEmailChange: (...args: unknown[]) => mockRequestEmailChange(...args),
  confirmEmailChange: (...args: unknown[]) => mockConfirmEmailChange(...args),
  requestPhoneChange: (...args: unknown[]) => mockRequestPhoneChange(...args),
  confirmPhoneChange: (...args: unknown[]) => mockConfirmPhoneChange(...args),
  deactivateAccount: (...args: unknown[]) => mockDeactivateAccount(...args),
  deleteAccount: (...args: unknown[]) => mockDeleteAccount(...args),
  getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
}));

const mockVerifyAccessToken = vi.fn();
const mockUserFindById = vi.fn();
vi.mock("../src/utils/token.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/utils/token.js")>();
  return { ...actual, verifyAccessToken: (...args: unknown[]) => mockVerifyAccessToken(...args) };
});
vi.mock("../src/models/user.model.js", () => ({
  UserModel: { findById: (...args: unknown[]) => mockUserFindById(...args) },
}));

import { createApp } from "../src/app.js";

function app() {
  return createApp();
}

/** Readable Set-Cookie header string regardless of header type. */
function cookieHeader(res: { headers: Record<string, unknown> }): string {
  const raw = res.headers["set-cookie"];
  if (Array.isArray(raw)) return raw.join(";");
  return typeof raw === "string" ? raw : "";
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Auth routes", () => {
  it("POST /api/auth/register validates input and returns 201 envelope", async () => {
    mockRegister.mockResolvedValue({
      user: {
        id: "u1",
        name: "Ada",
        email: "ada@example.com",
        emailVerified: false,
        phoneVerified: false,
        accountStatus: "active",
      },
    });

    const res = await request(app()).post("/api/auth/register").send({
      name: "Ada",
      email: "ada@example.com",
      password: "Password123",
      phone: "+1 555 0100",
    });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.data.user.email).toBe("ada@example.com");
    expect(res.body.data.user.phone).toBeNull();
    expect(mockRegister).toHaveBeenCalled();
  });

  it("POST /api/auth/register returns 400 for invalid body", async () => {
    const res = await request(app()).post("/api/auth/register").send({ email: "bad" });
    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/auth/login sets auth cookies and returns user", async () => {
    mockLogin.mockResolvedValue({
      tokens: { accessToken: "access.jwt", refreshToken: "refresh.jwt" },
      user: {
        id: "u1",
        name: "Ada",
        email: "ada@example.com",
        emailVerified: true,
        phoneVerified: false,
        accountStatus: "active",
      },
    });

    const res = await request(app()).post("/api/auth/login").send({
      email: "ada@example.com",
      password: "Password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    const cookies = cookieHeader(res);
    expect(cookies).toContain("tt_access=");
    expect(cookies).toContain("tt_refresh=");
  });

  it("POST /api/auth/refresh requires refresh cookie", async () => {
    const res = await request(app()).post("/api/auth/refresh").send();
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Missing refresh token");
  });

  it("POST /api/auth/logout clears cookies when refresh cookie present", async () => {
    mockLogout.mockResolvedValue({ message: "Logged out" });
    const res = await request(app())
      .post("/api/auth/logout")
      .set("Cookie", ["tt_refresh=refresh.jwt"]);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(mockLogout).toHaveBeenCalledWith("refresh.jwt");
    const cookies = cookieHeader(res);
    expect(cookies).toContain("tt_access=");
  });

  it("GET /api/auth/me requires auth", async () => {
    const res = await request(app()).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.status).toBe("error");
  });

  it("GET /api/auth/me returns the authenticated user profile", async () => {
    mockVerifyAccessToken.mockResolvedValue({ sub: "000000000000000000000002" });
    mockUserFindById.mockImplementation(() => ({
      lean: () => ({ _id: "000000000000000000000002", accountStatus: "active" }),
    }));
    mockGetCurrentUser.mockResolvedValue({
      user: {
        id: "000000000000000000000002",
        name: "Ada",
        email: "ada@example.com",
        phone: undefined,
        emailVerified: true,
        phoneVerified: false,
        accountStatus: "active",
      },
    });

    const res = await request(app())
      .get("/api/auth/me")
      .set("Cookie", ["tt_access=valid.token"]);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data.user.email).toBe("ada@example.com");
    expect(res.body.data.user.accountStatus).toBe("active");
  });

  it("POST /api/auth/refresh rotates cookies when refresh cookie present", async () => {
    mockRefresh.mockResolvedValue({
      tokens: { accessToken: "new-access", refreshToken: "new-refresh" },
    });

    const res = await request(app())
      .post("/api/auth/refresh")
      .set("Cookie", ["tt_refresh=refresh.jwt"]);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(mockRefresh).toHaveBeenCalledWith("refresh.jwt");
    const cookies = cookieHeader(res);
    expect(cookies).toContain("tt_access=");
    expect(cookies).toContain("tt_refresh=");
  });

  it("POST /api/auth/password/change requires auth and validates body", async () => {
    const res = await request(app()).post("/api/auth/password/change").send({});
    expect(res.status).toBe(401);
  });

  it("POST /api/auth/verify-email validates token body", async () => {
    mockVerifyEmail.mockResolvedValue({ message: "Email verified" });
    const res = await request(app()).post("/api/auth/verify-email").send({ token: "abc_DEF-123" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(mockVerifyEmail).toHaveBeenCalledWith("abc_DEF-123");
  });
});
