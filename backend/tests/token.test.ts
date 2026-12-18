import { describe, expect, it } from "vitest";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../src/utils/token.js";
import { AppError } from "../src/types/errors.js";

const USER_ID = "507f1f77bcf86cd799439011";
const SESSION_ID = "507f191e810c19729de860ea";

describe("access tokens", () => {
  it("signs and verifies a valid access token", async () => {
    const token = await signAccessToken(USER_ID);
    const payload = await verifyAccessToken(token);

    expect(payload.sub).toBe(USER_ID);
  });

  it("embeds the user id in the signed payload", async () => {
    const token = await signAccessToken(USER_ID);
    const [, payloadB64] = token.split(".");
    const payload = JSON.parse(Buffer.from(payloadB64!, "base64url").toString());

    expect(payload.sub).toBe(USER_ID);
    expect(typeof payload.iat).toBe("number");
    expect(typeof payload.exp).toBe("number");
  });

  it("rejects a token signed with the wrong secret", async () => {
    const { SignJWT } = await import("jose");
    const wrongKey = new TextEncoder().encode("another-secret-that-is-long-enough-32+");
    const forged = await new SignJWT({ sub: USER_ID })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(wrongKey);

    await expect(verifyAccessToken(forged)).rejects.toThrow(AppError);
  });

  it("rejects a tampered token", async () => {
    const token = await signAccessToken(USER_ID);
    const tampered = token.slice(0, -3) + "abc";

    await expect(verifyAccessToken(tampered)).rejects.toThrow(AppError);
  });

  it("rejects an empty string", async () => {
    await expect(verifyAccessToken("")).rejects.toThrow(AppError);
  });

  it("throws 401 on failure", async () => {
    try {
      await verifyAccessToken("not-a-jwt");
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      if (err instanceof AppError) {
        expect(err.statusCode).toBe(401);
      }
    }
  });

  it("rejects a token whose sub is not an ObjectId", async () => {
    const token = await signAccessToken("not-an-object-id");

    try {
      await verifyAccessToken(token);
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      if (err instanceof AppError) {
        expect(err.statusCode).toBe(401);
      }
    }
  });
});

describe("refresh tokens", () => {
  it("signs and verifies a valid refresh token with both claims", async () => {
    const token = await signRefreshToken(USER_ID, SESSION_ID);
    const payload = await verifyRefreshToken(token);

    expect(payload.sub).toBe(USER_ID);
    expect(payload.sid).toBe(SESSION_ID);
  });

  it("rejects a refresh token verified with the access secret", async () => {
    // A refresh token must not validate as an access token and vice versa.
    const refresh = await signRefreshToken(USER_ID, SESSION_ID);

    await expect(verifyAccessToken(refresh)).rejects.toThrow(AppError);
  });

  it("rejects an access token verified as a refresh token", async () => {
    const access = await signAccessToken(USER_ID);

    await expect(verifyRefreshToken(access)).rejects.toThrow(AppError);
  });

  it("rejects a tampered refresh token", async () => {
    const token = await signRefreshToken(USER_ID, SESSION_ID);
    const tampered = token.slice(0, -4) + "wxyz";

    await expect(verifyRefreshToken(tampered)).rejects.toThrow(AppError);
  });

  it("throws 401 on failure", async () => {
    try {
      await verifyRefreshToken("garbage");
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      if (err instanceof AppError) {
        expect(err.statusCode).toBe(401);
      }
    }
  });

  it("rejects a refresh token whose sid is not an ObjectId", async () => {
    const token = await signRefreshToken(USER_ID, "not-a-session-id");

    await expect(verifyRefreshToken(token)).rejects.toThrow(AppError);
  });
});
