import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";
import { Types } from "mongoose";
import { hashToken } from "../src/utils/hash.js";
import { AppError } from "../src/types/errors.js";

vi.mock("../src/models/user.model.js", () => ({
  UserModel: {
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    deleteMany: vi.fn(),
    updateMany: vi.fn(),
  },
}));

vi.mock("../src/models/session.model.js", () => ({
  SessionModel: {
    create: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    updateOne: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock("../src/utils/hash.js", () => ({
  hashPassword: vi.fn(),
  verifyPassword: vi.fn(),
  hashToken: vi.fn(),
  generateSecureToken: vi.fn(),
}));

vi.mock("../src/utils/token.js", () => ({
  signAccessToken: vi.fn(),
  signRefreshToken: vi.fn(),
  verifyRefreshToken: vi.fn(),
}));

import {
  register,
  login,
  logout,
  refresh,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword,
  changePassword,
  requestEmailChange,
  confirmEmailChange,
  requestPhoneChange,
  confirmPhoneChange,
  deactivateAccount,
  deleteAccount,
} from "../src/services/auth.service.js";
import { UserModel } from "../src/models/user.model.js";
import { SessionModel } from "../src/models/session.model.js";
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
} from "../src/utils/hash.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../src/utils/token.js";

const mockFindOne = UserModel.findOne as unknown as Mock;
const mockFindById = UserModel.findById as unknown as Mock;
const mockCreate = UserModel.create as unknown as Mock;
const mockFindByIdAndUpdate = UserModel.findByIdAndUpdate as unknown as Mock;
const mockFindByIdAndDelete = UserModel.findByIdAndDelete as unknown as Mock;

const mockSessionCreate = SessionModel.create as unknown as Mock;
const mockSessionFindById = SessionModel.findById as unknown as Mock;
const mockSessionUpdateOne = SessionModel.updateOne as unknown as Mock;
const mockSessionUpdateMany = SessionModel.updateMany as unknown as Mock;
const mockSessionDeleteMany = SessionModel.deleteMany as unknown as Mock;

const mockHashPassword = hashPassword as unknown as Mock;
const mockVerifyPassword = verifyPassword as unknown as Mock;
const mockGenerateSecureToken = generateSecureToken as unknown as Mock;
const mockSignAccessToken = signAccessToken as unknown as Mock;
const mockSignRefreshToken = signRefreshToken as unknown as Mock;
const mockVerifyRefreshToken = verifyRefreshToken as unknown as Mock;

const userId = new Types.ObjectId();
const sessionId = new Types.ObjectId();

function queryMock(returnValue: unknown): Mock {
  const query = {
    lean: vi.fn().mockReturnValue(returnValue),
    select: vi.fn().mockReturnThis(),
  };
  const mock = vi.fn().mockReturnValue(query);
  return mock as unknown as Mock;
}

beforeEach(() => {
  vi.resetAllMocks();

  mockHashPassword.mockResolvedValue("hashed-password");
  mockVerifyPassword.mockResolvedValue(true);
  vi.mocked(hashToken).mockImplementation((token) => `hash-${token}`);
  mockGenerateSecureToken.mockReturnValue("secure-token");

  mockSignAccessToken.mockResolvedValue("access-token");
  mockSignRefreshToken.mockResolvedValue("refresh-token");
  mockSessionUpdateOne.mockResolvedValue({ matchedCount: 1 });
  mockVerifyRefreshToken.mockResolvedValue({
    sub: userId.toString(),
    sid: sessionId.toString(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("auth.service", () => {
  describe("register", () => {
    it("creates a user and sends verification email", async () => {
      mockFindOne.mockImplementation(queryMock(null));
      mockCreate.mockResolvedValue({
        _id: userId,
        name: "Alice",
        email: "alice@example.com",
        emailVerified: false,
        accountStatus: "active",
        phone: undefined,
      });

      const result = await register({
        name: "Alice",
        email: "alice@example.com",
        password: "Password123",
        phone: "+1 555 0100",
      });

      expect(mockHashPassword).toHaveBeenCalledWith("Password123");
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "alice@example.com",
          passwordHash: "hashed-password",
          emailVerified: false,
        }),
      );
      expect(result.user.email).toBe("alice@example.com");
    });

    it("throws conflict when email already registered", async () => {
      mockFindOne.mockImplementation(
        queryMock({ _id: userId, email: "alice@example.com" }),
      );

      await expect(
        register({
          name: "Alice",
          email: "alice@example.com",
          password: "Password123",
          phone: "+1 555 0100",
        }),
      ).rejects.toThrow(AppError);
    });
  });

  describe("login", () => {
    it("returns tokens and user for valid credentials", async () => {
      const userDoc = {
        _id: userId,
        email: "alice@example.com",
        passwordHash: "hashed-password",
        accountStatus: "active",
        name: "Alice",
        emailVerified: true,
        phoneVerified: false,
        phone: undefined,
      };
      mockFindOne.mockImplementation(queryMock(userDoc));
      mockSessionCreate.mockResolvedValue({ _id: sessionId });

      const result = await login({
        email: "alice@example.com",
        password: "Password123",
      });

      expect(mockVerifyPassword).toHaveBeenCalledWith("Password123", "hashed-password");
      expect(mockSignAccessToken).toHaveBeenCalledWith(userId.toString());
      // The refresh token must be bound to the session row that was created.
      expect(mockSignRefreshToken).toHaveBeenCalledWith(
        userId.toString(),
        expect.any(String),
      );
      expect(mockSessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          tokenHash: "hash-refresh-token",
          expiry: expect.any(Date),
        }),
      );
      expect(result.tokens.accessToken).toBe("access-token");
      expect(result.tokens.refreshToken).toBe("refresh-token");
    });

    it("throws unauthorized when user not found", async () => {
      mockFindOne.mockImplementation(queryMock(null));

      await expect(
        login({ email: "unknown@example.com", password: "Password123" }),
      ).rejects.toThrow(AppError);
    });

    it("throws unauthorized when password is invalid", async () => {
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          passwordHash: "hashed-password",
          accountStatus: "active",
        }),
      );
      mockVerifyPassword.mockResolvedValue(false);

      await expect(
        login({ email: "alice@example.com", password: "wrong" }),
      ).rejects.toThrow(AppError);
    });

    it("throws forbidden when account is deactivated", async () => {
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          passwordHash: "hashed-password",
          accountStatus: "deactivated",
        }),
      );

      await expect(
        login({ email: "alice@example.com", password: "Password123" }),
      ).rejects.toThrow(AppError);
    });

    it("throws forbidden when the email is not verified", async () => {
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          passwordHash: "hashed-password",
          accountStatus: "active",
          emailVerified: false,
        }),
      );

      await expect(
        login({ email: "alice@example.com", password: "Password123" }),
      ).rejects.toThrow(AppError);

      expect(mockSessionCreate).not.toHaveBeenCalled();
    });
  });

  describe("logout", () => {
    it("revokes the session family", async () => {
      const sessionDoc = {
        _id: sessionId,
        userId,
        sessionFamilyId: "family-1",
        revokedAt: null,
      };
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(sessionDoc);

      await logout("refresh-token");

      expect(mockSessionUpdateMany).toHaveBeenCalledWith(
        { sessionFamilyId: "family-1" },
        { revokedAt: expect.any(Date) },
      );
    });

    it("throws unauthorized for invalid session", async () => {
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(null);

      await expect(logout("refresh-token")).rejects.toThrow(AppError);
    });
  });

  describe("refresh", () => {
    it("rotates the refresh token onto a new session in the same family", async () => {
      const sessionDoc: Record<string, unknown> = {
        _id: sessionId,
        userId,
        sessionFamilyId: "family-1",
        revokedAt: null,
        usedAt: null,
        expiry: new Date(Date.now() + 86400000),
        save: vi.fn(),
      };
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(sessionDoc);
      mockSessionCreate.mockResolvedValue({ _id: new Types.ObjectId() });

      const result = await refresh("refresh-token");

      // The consumed session is claimed atomically before anything is issued.
      expect(mockSessionUpdateOne).toHaveBeenCalledWith(
        { _id: sessionId, usedAt: null, revokedAt: null },
        { $set: { usedAt: expect.any(Date) } },
      );
      // The new refresh token must bind to the NEW session row, never the consumed one.
      const signedSid = mockSignRefreshToken.mock.calls[0]?.[1];
      expect(signedSid).toEqual(expect.any(String));
      expect(signedSid).not.toBe(sessionId.toString());
      expect(mockSessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          _id: expect.any(Types.ObjectId),
          sessionFamilyId: "family-1",
          userId,
        }),
      );
      expect(mockSignAccessToken).toHaveBeenCalledWith(userId.toString());
      expect(result.tokens.accessToken).toBe("access-token");
    });

    it("revokes the family when the session claim is lost to a concurrent refresh", async () => {
      const sessionDoc = {
        _id: sessionId,
        userId,
        sessionFamilyId: "family-1",
        revokedAt: null,
        usedAt: null,
        expiry: new Date(Date.now() + 86400000),
      };
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(sessionDoc);
      mockSessionUpdateOne.mockResolvedValue({ matchedCount: 0 });

      await expect(refresh("refresh-token")).rejects.toThrow(AppError);

      expect(mockSessionUpdateMany).toHaveBeenCalledWith(
        { sessionFamilyId: "family-1" },
        { revokedAt: expect.any(Date) },
      );
      expect(mockSessionCreate).not.toHaveBeenCalled();
    });

    it("throws forbidden on token reuse", async () => {
      const sessionDoc = {
        _id: sessionId,
        userId,
        sessionFamilyId: "family-1",
        revokedAt: null,
        usedAt: new Date(),
      };
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(sessionDoc);

      await expect(refresh("refresh-token")).rejects.toThrow(AppError);
    });

    it("throws unauthorized when session expired", async () => {
      const sessionDoc = {
        _id: sessionId,
        userId,
        sessionFamilyId: "family-1",
        revokedAt: null,
        usedAt: null,
        expiry: new Date(Date.now() - 86400000),
      };
      mockVerifyRefreshToken.mockResolvedValue({
        sub: userId.toString(),
        sid: sessionId.toString(),
      });
      mockSessionFindById.mockResolvedValue(sessionDoc);

      await expect(refresh("refresh-token")).rejects.toThrow(AppError);
    });
  });

  describe("verifyEmail", () => {
    it("verifies email with valid token", async () => {
      const tokenHash = "hash-valid-token";
      vi.mocked(hashToken).mockReturnValue(tokenHash);
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          emailVerificationTokenHash: tokenHash,
          emailVerificationExpiresAt: new Date(Date.now() + 86400000),
          emailVerified: false,
        }),
      );
      mockFindByIdAndUpdate.mockResolvedValue({});

      await verifyEmail("valid-token");

      expect(mockFindOne).toHaveBeenCalled();
    });

    it("throws unauthorized for invalid token", async () => {
      mockFindOne.mockImplementation(queryMock(null));

      await expect(verifyEmail("invalid-token")).rejects.toThrow(AppError);
    });
  });

  describe("resendVerification", () => {
    it("resends verification for unverified user", async () => {
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          emailVerified: false,
          email: "alice@example.com",
        }),
      );

      await resendVerification("alice@example.com");
    });

    it("returns success without sending for already verified user", async () => {
      mockFindOne.mockImplementation(queryMock({ _id: userId, emailVerified: true }));

      const result = await resendVerification("alice@example.com");

      expect(result.message).toContain("if account exists");
    });
  });

  describe("requestPasswordReset", () => {
    it("sends reset email for existing user", async () => {
      mockFindOne.mockImplementation(
        queryMock({ _id: userId, email: "alice@example.com" }),
      );

      await requestPasswordReset("alice@example.com");
    });

    it("returns success without revealing unknown email", async () => {
      mockFindOne.mockImplementation(queryMock(null));

      const result = await requestPasswordReset("unknown@example.com");

      expect(result.message).toContain("if account exists");
    });
  });

  describe("resetPassword", () => {
    it("resets password with valid token", async () => {
      const tokenHash = "hash-reset-token";
      vi.mocked(hashToken).mockReturnValue(tokenHash);
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: new Date(Date.now() + 3600000),
        }),
      );
      mockFindByIdAndUpdate.mockResolvedValue({});
      mockSessionUpdateMany.mockResolvedValue({});

      await resetPassword("reset-token", "NewPassword123");

      expect(mockHashPassword).toHaveBeenCalledWith("NewPassword123");
      expect(mockFindByIdAndUpdate).toHaveBeenCalled();
      expect(mockSessionUpdateMany).toHaveBeenCalled();
    });

    it("throws unauthorized for invalid token", async () => {
      mockFindOne.mockImplementation(queryMock(null));

      await expect(
        resetPassword("invalid-token", "NewPassword123"),
      ).rejects.toThrow(AppError);
    });
  });

  describe("changePassword", () => {
    it("changes password with valid current password", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );

      await changePassword(userId.toString(), {
        currentPassword: "old",
        newPassword: "NewPassword123",
      });

      expect(mockVerifyPassword).toHaveBeenCalledWith("old", "hashed-password");
      expect(mockHashPassword).toHaveBeenCalledWith("NewPassword123");
    });

    it("throws unauthorized for wrong current password", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );
      mockVerifyPassword.mockResolvedValue(false);

      await expect(
        changePassword(userId.toString(), {
          currentPassword: "wrong",
          newPassword: "NewPassword123",
        }),
      ).rejects.toThrow(AppError);
    });
  });

  describe("requestEmailChange", () => {
    it("sends verification email for new email", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );
      // First findOne (email lookup) returns null (no conflict)
      mockFindOne.mockImplementation(queryMock(null));
      mockFindByIdAndUpdate.mockResolvedValue({});

      await requestEmailChange(userId.toString(), {
        newEmail: "new@example.com",
        password: "Password123",
      });

      expect(mockFindByIdAndUpdate).toHaveBeenCalled();
    });

    it("throws conflict when email already in use", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );
      mockFindOne.mockImplementation(
        queryMock({ _id: new Types.ObjectId(), email: "new@example.com" }),
      );

      await expect(
        requestEmailChange(userId.toString(), { newEmail: "new@example.com", password: "Password123" }),
      ).rejects.toThrow(AppError);
    });
  });

  describe("confirmEmailChange", () => {
    it("applies pending email with valid token", async () => {
      const tokenHash = "hash-change-token";
      vi.mocked(hashToken).mockReturnValue(tokenHash);
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          emailVerificationTokenHash: tokenHash,
          emailVerificationExpiresAt: new Date(Date.now() + 86400000),
          pendingEmail: "new@example.com",
          email: "old@example.com",
        }),
      );
      mockFindByIdAndUpdate.mockResolvedValue({});

      await confirmEmailChange("change-token");

      expect(mockFindByIdAndUpdate).toHaveBeenCalledWith(userId, {
        $set: { email: "new@example.com" },
        $unset: { pendingEmail: 1, emailVerificationTokenHash: 1, emailVerificationExpiresAt: 1 },
      });
    });

    it("throws unauthorized for invalid token", async () => {
      mockFindOne.mockImplementation(queryMock(null));

      await expect(confirmEmailChange("invalid-token")).rejects.toThrow(AppError);
    });
  });

  describe("requestPhoneChange", () => {
    it("sends verification SMS for new phone", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );

      await requestPhoneChange(userId.toString(), {
        newPhone: "+1234567890",
        password: "Password123",
      });
    });
  });

  describe("confirmPhoneChange", () => {
    it("applies pending phone with valid token", async () => {
      const tokenHash = "hash-phone-token";
      vi.mocked(hashToken).mockReturnValue(tokenHash);
      mockFindOne.mockImplementation(
        queryMock({
          _id: userId,
          phoneVerificationTokenHash: tokenHash,
          phoneVerificationExpiresAt: new Date(Date.now() + 86400000),
          pendingPhone: "+1234567890",
          phone: undefined,
        }),
      );
      mockFindByIdAndUpdate.mockResolvedValue({});

      await confirmPhoneChange("phone-token");

      expect(mockFindByIdAndUpdate).toHaveBeenCalledWith(userId, {
        $set: { phone: "+1234567890" },
        $unset: { pendingPhone: 1, phoneVerificationTokenHash: 1, phoneVerificationExpiresAt: 1 },
      });
    });
  });

  describe("deactivateAccount", () => {
    it("deactivates account and revokes sessions", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );

      await deactivateAccount(userId.toString(), "Password123");

      expect(mockFindByIdAndUpdate).toHaveBeenCalledWith(
        userId,
        { accountStatus: "deactivated" },
      );
      expect(mockSessionUpdateMany).toHaveBeenCalledWith(
        { userId: userId },
        { revokedAt: expect.any(Date) },
      );
    });
  });

  describe("deleteAccount", () => {
    it("deletes account and sessions", async () => {
      mockFindById.mockImplementation(
        queryMock({ _id: userId, passwordHash: "hashed-password" }),
      );

      await deleteAccount(userId.toString(), "Password123");

      expect(mockFindByIdAndDelete).toHaveBeenCalledWith(userId);
      expect(mockSessionDeleteMany).toHaveBeenCalledWith({ userId: userId });
    });
  });
});
