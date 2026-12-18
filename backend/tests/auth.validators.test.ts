import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  confirmEmailChangeSchema,
  confirmPhoneChangeSchema,
  deactivateAccountSchema,
  deleteAccountSchema,
  loginSchema,
  registerSchema,
  requestEmailChangeSchema,
  requestPasswordResetSchema,
  requestPhoneChangeSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../src/validators/auth.validators.js";
import type { RegisterInput } from "../src/validators/auth.validators.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function expectInvalid(schema: { safeParse: (d: unknown) => { success: boolean } }, data: unknown) {
  const result = schema.safeParse(data);
  expect(result.success).toBe(false);
  return result;
}

function expectValid<T>(schema: { safeParse: (d: unknown) => { success: boolean; data?: T } }, data: unknown): T {
  const result = schema.safeParse(data);
  expect(result.success).toBe(true);
  return (result as { data: T }).data;
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    const data = expectValid<RegisterInput>(registerSchema, {
      name: "Ada Lovelace",
      email: "Ada@Example.COM",
      password: "engine123",
      phone: "+44 20 7946 0958",
    });

    expect(data.name).toBe("Ada Lovelace");
    expect(data.email).toBe("ada@example.com"); // lowercased
    expect(data.phone).toBe("+44 20 7946 0958");
  });

  it("accepts a phone without formatting characters", () => {
    const data = expectValid<RegisterInput>(registerSchema, {
      name: "Ada",
      email: "ada@example.com",
      password: "engine123",
      phone: "08012345678",
    });

    expect(data.phone).toBe("08012345678");
  });

  it("rejects a missing phone", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "engine123",
    });
  });

  it("rejects a blank phone after trim", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "engine123",
      phone: "   ",
    });
  });

  it("rejects a missing name", () => {
    expectInvalid(registerSchema, {
      email: "a@b.co",
      password: "engine123",
      phone: "+1 555 0100",
    });
  });

  it("rejects an empty name after trim", () => {
    expectInvalid(registerSchema, {
      name: "   ",
      email: "a@b.co",
      password: "engine123",
      phone: "+1 555 0100",
    });
  });

  it("rejects an invalid email", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "not-an-email",
      password: "engine123",
      phone: "+1 555 0100",
    });
  });

  it("rejects a password shorter than 8 characters", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "abc123",
      phone: "+1 555 0100",
    });
  });

  it("rejects a password with no digit", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "onlyletters",
      phone: "+1 555 0100",
    });
  });

  it("rejects a password with no letter", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "12345678",
      phone: "+1 555 0100",
    });
  });

  it("rejects an invalid phone format", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "engine123",
      phone: "call-me-maybe",
    });
  });

  it("rejects a phone with too few digits", () => {
    expectInvalid(registerSchema, {
      name: "Ada",
      email: "a@b.co",
      password: "engine123",
      phone: "12345",
    });
  });
});

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    const data = expectValid(loginSchema, { email: "User@Example.com", password: "whatever" });
    expect(data.email).toBe("user@example.com");
  });

  it("rejects a missing email", () => {
    expectInvalid(loginSchema, { password: "x" });
  });

  it("rejects a missing password", () => {
    expectInvalid(loginSchema, { email: "a@b.co" });
  });

  it("does not enforce password strength on login", () => {
    // Login only requires non-empty — strength rules apply to registration/reset.
    expectValid(loginSchema, { email: "a@b.co", password: "x" });
  });
});

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------

describe("verifyEmailSchema", () => {
  it("accepts a base64url token", () => {
    expectValid(verifyEmailSchema, { token: "abcDEF123_-xyz" });
  });

  it("rejects a missing token", () => {
    expectInvalid(verifyEmailSchema, {});
  });

  it("rejects a token with invalid characters", () => {
    expectInvalid(verifyEmailSchema, { token: "has spaces!" });
  });
});

describe("resendVerificationSchema", () => {
  it("accepts a valid email", () => {
    expectValid(resendVerificationSchema, { email: "ada@example.com" });
  });

  it("rejects an invalid email", () => {
    expectInvalid(resendVerificationSchema, { email: "nope" });
  });
});

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

describe("requestPasswordResetSchema", () => {
  it("accepts a valid email", () => {
    expectValid(requestPasswordResetSchema, { email: "ada@example.com" });
  });

  it("rejects an invalid email", () => {
    expectInvalid(requestPasswordResetSchema, { email: "not-email" });
  });
});

describe("resetPasswordSchema", () => {
  it("accepts a token and a strong new password", () => {
    expectValid(resetPasswordSchema, { token: "abc123_-", newPassword: "brandNew99" });
  });

  it("rejects a weak new password", () => {
    expectInvalid(resetPasswordSchema, { token: "abc123", newPassword: "short" });
  });

  it("rejects a missing token", () => {
    expectInvalid(resetPasswordSchema, { newPassword: "brandNew99" });
  });
});

describe("changePasswordSchema", () => {
  it("accepts current + new password", () => {
    expectValid(changePasswordSchema, { currentPassword: "oldPass1", newPassword: "newPass2" });
  });

  it("rejects a missing current password", () => {
    expectInvalid(changePasswordSchema, { newPassword: "newPass2" });
  });

  it("rejects a weak new password", () => {
    expectInvalid(changePasswordSchema, { currentPassword: "oldPass1", newPassword: "weak" });
  });
});

// ---------------------------------------------------------------------------
// Email change
// ---------------------------------------------------------------------------

describe("requestEmailChangeSchema", () => {
  it("accepts a new email and password", () => {
    const data = expectValid(requestEmailChangeSchema, {
      newEmail: "New@Example.com",
      password: "whatever1",
    });
    expect(data.newEmail).toBe("new@example.com");
  });

  it("rejects an invalid new email", () => {
    expectInvalid(requestEmailChangeSchema, { newEmail: "bad", password: "whatever1" });
  });

  it("rejects a missing password", () => {
    expectInvalid(requestEmailChangeSchema, { newEmail: "a@b.co" });
  });
});

describe("confirmEmailChangeSchema", () => {
  it("accepts a token", () => {
    expectValid(confirmEmailChangeSchema, { token: "abcDEF123" });
  });

  it("rejects a missing token", () => {
    expectInvalid(confirmEmailChangeSchema, {});
  });
});

// ---------------------------------------------------------------------------
// Phone change
// ---------------------------------------------------------------------------

describe("requestPhoneChangeSchema", () => {
  it("accepts a new phone and password", () => {
    expectValid(requestPhoneChangeSchema, { newPhone: "+1 555 0100", password: "whatever1" });
  });

  it("rejects an invalid phone", () => {
    expectInvalid(requestPhoneChangeSchema, { newPhone: "abc", password: "whatever1" });
  });

  it("rejects a missing password", () => {
    expectInvalid(requestPhoneChangeSchema, { newPhone: "+1 555 0100" });
  });
});

describe("confirmPhoneChangeSchema", () => {
  it("accepts a token", () => {
    expectValid(confirmPhoneChangeSchema, { token: "abcDEF123" });
  });

  it("rejects a missing token", () => {
    expectInvalid(confirmPhoneChangeSchema, {});
  });
});

// ---------------------------------------------------------------------------
// Account lifecycle
// ---------------------------------------------------------------------------

describe("deactivateAccountSchema", () => {
  it("accepts a password confirmation", () => {
    expectValid(deactivateAccountSchema, { password: "whatever1" });
  });

  it("rejects a missing password", () => {
    expectInvalid(deactivateAccountSchema, {});
  });
});

describe("deleteAccountSchema", () => {
  it("accepts a password confirmation", () => {
    expectValid(deleteAccountSchema, { password: "whatever1" });
  });

  it("rejects a missing password", () => {
    expectInvalid(deleteAccountSchema, {});
  });
});
