import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------

/** Email: trimmed, lowercased, max 254 chars (RFC 5321 practical limit). */
const email = z
  .email("Must be a valid email address")
  .max(254, "Email must be at most 254 characters")
  .transform((value) => value.toLowerCase().trim());

/** Password: 8–128 chars, at least one letter and one number. */
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/[0-9]/, "Password must contain at least one number");

/** Verification / reset token (base64url, 32 bytes → 43 chars). */
const token = z
  .string()
  .min(1, "Token is required")
  .max(128, "Token is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Token contains invalid characters");

/** Name: trimmed, 1–100 chars. */
const name = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be at most 100 characters");

/** Phone: optional, digits / spaces / dashes / parens / leading +, max 30. */
const phone = z
  .string()
  .trim()
  .max(30, "Phone must be at most 30 characters")
  .regex(/^\+?[0-9\s\-()]+$/, "Phone contains invalid characters")
  .refine((value) => value.replace(/\D/g, "").length >= 7, {
    message: "Phone must have at least 7 digits",
  });

// ---------------------------------------------------------------------------
// Registration & verification
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
  name,
  email,
  password,
  phone: phone.optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const verifyEmailSchema = z.object({
  token,
});
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const resendVerificationSchema = z.object({
  email,
});
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .max(254, "Email must be at most 254 characters")
    .transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1, "Password is required").max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export const requestPasswordResetSchema = z.object({
  email,
});
export type RequestPasswordResetInput = z.infer<typeof requestPasswordResetSchema>;

export const resetPasswordSchema = z.object({
  token,
  newPassword: password,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(128),
  newPassword: password,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// ---------------------------------------------------------------------------
// Email change (pending email flow)
// ---------------------------------------------------------------------------

export const requestEmailChangeSchema = z.object({
  newEmail: email,
  password: z.string().min(1, "Password is required").max(128),
});
export type RequestEmailChangeInput = z.infer<typeof requestEmailChangeSchema>;

export const confirmEmailChangeSchema = z.object({
  token,
});
export type ConfirmEmailChangeInput = z.infer<typeof confirmEmailChangeSchema>;

// ---------------------------------------------------------------------------
// Phone change (pending phone flow)
// ---------------------------------------------------------------------------

export const requestPhoneChangeSchema = z.object({
  newPhone: phone,
  password: z.string().min(1, "Password is required").max(128),
});
export type RequestPhoneChangeInput = z.infer<typeof requestPhoneChangeSchema>;

export const confirmPhoneChangeSchema = z.object({
  token,
});
export type ConfirmPhoneChangeInput = z.infer<typeof confirmPhoneChangeSchema>;

// ---------------------------------------------------------------------------
// Account lifecycle
// ---------------------------------------------------------------------------

export const deactivateAccountSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
});
export type DeactivateAccountInput = z.infer<typeof deactivateAccountSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
