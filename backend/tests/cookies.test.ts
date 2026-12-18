import { describe, expect, it } from "vitest";
import { setAuthCookies, clearAuthCookies } from "../src/utils/cookies.js";

/** Minimal mock of Express Response that records cookie calls. */
function mockRes() {
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  const cleared: Array<{ name: string; options: Record<string, unknown> }> = [];

  return {
    cookies,
    cleared,
    cookie(name: string, value: string, options: Record<string, unknown>) {
      cookies.push({ name, value, options });
      return this;
    },
    clearCookie(name: string, options: Record<string, unknown>) {
      cleared.push({ name, options });
      return this;
    },
  };
}

describe("setAuthCookies", () => {
  it("sets both access and refresh cookies", () => {
    const res = mockRes();
    setAuthCookies(res as never, "access-jwt", "refresh-jwt");

    expect(res.cookies).toHaveLength(2);
    expect(res.cookies[0]?.name).toBe("tt_access");
    expect(res.cookies[0]?.value).toBe("access-jwt");
    expect(res.cookies[1]?.name).toBe("tt_refresh");
    expect(res.cookies[1]?.value).toBe("refresh-jwt");
  });

  it("marks both cookies HttpOnly", () => {
    const res = mockRes();
    setAuthCookies(res as never, "a", "r");

    for (const c of res.cookies) {
      expect(c.options.httpOnly).toBe(true);
    }
  });

  it("uses the configured path", () => {
    const res = mockRes();
    setAuthCookies(res as never, "a", "r");

    for (const c of res.cookies) {
      expect(c.options.path).toBe("/api/auth");
    }
  });

  it("sets maxAge matching each token's TTL", () => {
    const res = mockRes();
    setAuthCookies(res as never, "a", "r");

    // ACCESS_TOKEN_TTL=15m → 900 000 ms; REFRESH_TOKEN_TTL=30d → 2 592 000 000 ms
    expect(res.cookies[0]?.options.maxAge).toBe(15 * 60 * 1000);
    expect(res.cookies[1]?.options.maxAge).toBe(30 * 24 * 60 * 60 * 1000);
  });
});

describe("clearAuthCookies", () => {
  it("clears both cookies with matching options", () => {
    const res = mockRes();
    clearAuthCookies(res as never);

    expect(res.cleared).toHaveLength(2);
    expect(res.cleared[0]?.name).toBe("tt_access");
    expect(res.cleared[1]?.name).toBe("tt_refresh");

    for (const c of res.cleared) {
      expect(c.options.httpOnly).toBe(true);
      expect(c.options.path).toBe("/api/auth");
    }
  });

  it("does not set any new cookies", () => {
    const res = mockRes();
    clearAuthCookies(res as never);

    expect(res.cookies).toHaveLength(0);
  });
});
