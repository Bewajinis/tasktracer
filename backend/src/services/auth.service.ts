import { Types } from "mongoose";
import { UserModel } from "../models/user.model.js";
import { SessionModel } from "../models/session.model.js";
import {
  hashPassword,
  verifyPassword,
  hashToken,
  generateSecureToken,
} from "../utils/hash.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";
import { AppError } from "../types/errors.js";
import { env } from "../config/env.js";
import { MockNotificationProvider } from "../providers/mock-notification.provider.js";

const notificationProvider = new MockNotificationProvider();

export interface SerializedUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  accountStatus: "active" | "deactivated";
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

function serializeUser(user: {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  accountStatus: "active" | "deactivated";
}): SerializedUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    accountStatus: user.accountStatus,
  };
}

async function findUserByEmail(email: string) {
  return UserModel.findOne({ email }).lean();
}

async function findUserByIdWithPassword(userId: Types.ObjectId) {
  return UserModel.findById(userId).select("+passwordHash").lean();
}

/**
 * Issue a new refresh session: the session id is generated first so the
 * refresh token can be bound to *this* session row (never a previous one),
 * then the row is stored with the token's hash.
 */
async function issueSession(
  userId: Types.ObjectId,
  sessionFamilyId = new Types.ObjectId().toString(),
): Promise<{ sessionId: Types.ObjectId; sessionFamilyId: string; refreshToken: string }> {
  const sessionId = new Types.ObjectId();
  const refreshToken = await signRefreshToken(userId.toString(), sessionId.toString());
  const expiry = new Date(Date.now() + parseTtlMs(env.REFRESH_TOKEN_TTL));

  await SessionModel.create({
    _id: sessionId,
    userId,
    tokenHash: hashToken(refreshToken),
    sessionFamilyId,
    expiry,
  });

  return { sessionId, sessionFamilyId, refreshToken };
}

/** Revoke every session descended from one login (used on logout / reuse detection). */
async function revokeSessionFamily(sessionFamilyId: string): Promise<void> {
  await SessionModel.updateMany(
    { sessionFamilyId },
    { revokedAt: new Date() },
  );
}

function parseTtlMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) return 0;
  const value = Number(match[1]);
  const unit = match[2] as "s" | "m" | "h" | "d";
  const multipliers: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return value * (multipliers[unit] ?? 0);
}

/** Register a new user. Email verification is required before the account is active. */
export async function register(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw AppError.conflict("Email already registered");
  }

  const passwordHash = await hashPassword(input.password);
  const verificationToken = generateSecureToken();
  const emailVerificationTokenHash = hashToken(verificationToken);
  const emailVerificationExpiresAt = new Date(
    Date.now() + parseTtlMs(env.REFRESH_TOKEN_TTL),
  );

  const user = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase().trim(),
    phone: input.phone,
    passwordHash,
    accountStatus: "active",
    emailVerified: false,
    emailVerificationTokenHash,
    emailVerificationExpiresAt,
    preferences: {
      timezone: "UTC",
      emailNotifications: true,
      smsNotifications: false,
      workingHours: {
        mon: { start: "09:00", end: "17:00" },
        tue: { start: "09:00", end: "17:00" },
        wed: { start: "09:00", end: "17:00" },
        thu: { start: "09:00", end: "17:00" },
        fri: { start: "09:00", end: "17:00" },
        sat: { start: "09:00", end: "17:00" },
        sun: { start: "09:00", end: "17:00" },
      },
      dailyGoal: 0,
      weeklyGoal: 0,
    },
  });

  await notificationProvider.sendVerificationEmail(
    input.email,
    verificationToken,
  );

  return { user: serializeUser(user) };
}

/** Log in with email and password. Returns access + refresh tokens and user profile. */
export async function login(input: {
  email: string;
  password: string;
}) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase().trim() })
    .select("+passwordHash")
    .lean();

  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  if (user.accountStatus !== "active") {
    throw AppError.forbidden("Account deactivated");
  }

  // Verification is required before an account may be used (see register()).
  if (!user.emailVerified) {
    throw AppError.forbidden("Email not verified — request a new verification link");
  }

  const { refreshToken } = await issueSession(user._id);
  const accessToken = await signAccessToken(user._id.toString());

  return {
    tokens: { accessToken, refreshToken },
    user: serializeUser(user),
  };
}

/** Log out: revoke the session and its entire family. */
export async function logout(refreshToken: string) {
  const payload = await verifyRefreshToken(refreshToken);
  const userId = new Types.ObjectId(payload.sub);
  const sessionId = new Types.ObjectId(payload.sid);

  const session = await SessionModel.findById(sessionId);
  if (!session || session.userId.toString() !== userId.toString()) {
    throw AppError.unauthorized("Invalid session");
  }

  await revokeSessionFamily(session.sessionFamilyId);

  return { message: "Logged out" };
}

/** Refresh access token: rotate the refresh token onto a brand-new session row. */
export async function refresh(refreshToken: string) {
  const payload = await verifyRefreshToken(refreshToken);
  const userId = new Types.ObjectId(payload.sub);
  const sessionId = new Types.ObjectId(payload.sid);

  const session = await SessionModel.findById(sessionId);
  if (!session || session.userId.toString() !== userId.toString()) {
    throw AppError.unauthorized("Invalid session");
  }

  if (session.revokedAt) {
    throw AppError.forbidden("Session revoked");
  }

  if (session.usedAt) {
    // Token reuse detected: revoke the whole family
    await revokeSessionFamily(session.sessionFamilyId);
    throw AppError.forbidden("Token reuse detected — all sessions revoked");
  }

  if (session.expiry < new Date()) {
    throw AppError.unauthorized("Session expired");
  }

  // Atomically claim the session so only one concurrent refresh can rotate it.
  const claim = await SessionModel.updateOne(
    { _id: sessionId, usedAt: null, revokedAt: null },
    { $set: { usedAt: new Date() } },
  );
  if (claim.matchedCount === 0) {
    await revokeSessionFamily(session.sessionFamilyId);
    throw AppError.forbidden("Token reuse detected — all sessions revoked");
  }

  // The new refresh token must bind to the *new* session row created below:
  // signing it with the old session id would make the next refresh look like reuse.
  const { refreshToken: newRefreshToken } = await issueSession(
    userId,
    session.sessionFamilyId,
  );

  const accessToken = await signAccessToken(userId.toString());

  return {
    tokens: { accessToken, refreshToken: newRefreshToken },
  };
}

/** Verify email address using the verification token. */
export async function verifyEmail(token: string) {
  const tokenHash = hashToken(token);

  const user = await UserModel.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).lean();

  if (!user) {
    throw AppError.unauthorized("Invalid or expired verification token");
  }

  await UserModel.findByIdAndUpdate(user._id, {
    $set: { emailVerified: true },
    $unset: { emailVerificationTokenHash: 1, emailVerificationExpiresAt: 1 },
  });

  return { message: "Email verified" };
}

/** Resend email verification token. */
export async function resendVerification(email: string) {
  const user = await findUserByEmail(email);
  if (!user || user.emailVerified) {
    return { message: "Verification email sent if account exists" };
  }

  const verificationToken = generateSecureToken();
  const emailVerificationTokenHash = hashToken(verificationToken);
  const emailVerificationExpiresAt = new Date(
    Date.now() + parseTtlMs(env.REFRESH_TOKEN_TTL),
  );

  await UserModel.findByIdAndUpdate(user._id, {
    emailVerificationTokenHash,
    emailVerificationExpiresAt,
  });

  await notificationProvider.sendVerificationEmail(email, verificationToken);

  return { message: "Verification email resent" };
}

/** Request a password reset token (mock email). */
export async function requestPasswordReset(email: string) {
  const user = await findUserByEmail(email);
  if (!user) {
    return { message: "Password reset email sent if account exists" };
  }

  const resetToken = generateSecureToken();
  const passwordResetTokenHash = hashToken(resetToken);
  const passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await UserModel.findByIdAndUpdate(user._id, {
    passwordResetTokenHash,
    passwordResetExpiresAt,
  });

  await notificationProvider.sendPasswordResetEmail(email, resetToken);

  return { message: "Password reset email sent" };
}

/** Reset password using a reset token. */
export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = hashToken(token);

  const user = await UserModel.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).lean();

  if (!user) {
    throw AppError.unauthorized("Invalid or expired reset token");
  }

  const passwordHash = await hashPassword(newPassword);

  await UserModel.findByIdAndUpdate(user._id, {
    $set: { passwordHash },
    $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
  });

  // Revoke all sessions to force re-login with new password
  await SessionModel.updateMany({ userId: user._id }, { revokedAt: new Date() });

  return { message: "Password reset" };
}

/** Change password for an authenticated user. */
export async function changePassword(userId: string, input: {
  currentPassword: string;
  newPassword: string;
}) {
  const user = await findUserByIdWithPassword(new Types.ObjectId(userId));
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordHash = await hashPassword(input.newPassword);

  await UserModel.findByIdAndUpdate(user._id, { passwordHash });

  // Revoke all sessions to force re-login with new password
  await SessionModel.updateMany({ userId: user._id }, { revokedAt: new Date() });

  return { message: "Password changed" };
}

/** Request an email change (pending confirmation). */
export async function requestEmailChange(userId: string, input: {
  newEmail: string;
  password: string;
}) {
  const user = await findUserByIdWithPassword(new Types.ObjectId(userId));
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const existing = await UserModel.findOne({
    email: input.newEmail.toLowerCase().trim(),
    _id: { $ne: user._id },
  }).lean();
  if (existing) {
    throw AppError.conflict("Email already in use");
  }

  const changeToken = generateSecureToken();
  const tokenHash = hashToken(changeToken);
  const expiresAt = new Date(Date.now() + parseTtlMs(env.REFRESH_TOKEN_TTL));

  await UserModel.findByIdAndUpdate(user._id, {
    pendingEmail: input.newEmail.toLowerCase().trim(),
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: expiresAt,
  });

  await notificationProvider.sendVerificationEmail(input.newEmail, changeToken);

  return { message: "Email change verification sent" };
}

/** Confirm an email change using the verification token. */
export async function confirmEmailChange(token: string) {
  const tokenHash = hashToken(token);

  const user = await UserModel.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
    pendingEmail: { $exists: true, $ne: null },
  }).lean();

  if (!user || !user.pendingEmail) {
    throw AppError.unauthorized("Invalid or expired email change token");
  }

  await UserModel.findByIdAndUpdate(user._id, {
    $set: { email: user.pendingEmail },
    $unset: { pendingEmail: 1, emailVerificationTokenHash: 1, emailVerificationExpiresAt: 1 },
  });

  return { message: "Email changed" };
}

/** Request a phone change (pending confirmation). */
export async function requestPhoneChange(userId: string, input: {
  newPhone: string;
  password: string;
}) {
  const user = await findUserByIdWithPassword(new Types.ObjectId(userId));
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const changeToken = generateSecureToken();
  const tokenHash = hashToken(changeToken);
  const expiresAt = new Date(Date.now() + parseTtlMs(env.REFRESH_TOKEN_TTL));

  await UserModel.findByIdAndUpdate(user._id, {
    pendingPhone: input.newPhone,
    phoneVerificationTokenHash: tokenHash,
    phoneVerificationExpiresAt: expiresAt,
  });

  await notificationProvider.sendVerificationSms(input.newPhone, changeToken);

  return { message: "Phone change verification sent" };
}

/** Confirm a phone change using the verification token. */
export async function confirmPhoneChange(token: string) {
  const tokenHash = hashToken(token);

  const user = await UserModel.findOne({
    phoneVerificationTokenHash: tokenHash,
    phoneVerificationExpiresAt: { $gt: new Date() },
    pendingPhone: { $exists: true, $ne: null },
  }).lean();

  if (!user || !user.pendingPhone) {
    throw AppError.unauthorized("Invalid or expired phone change token");
  }

  await UserModel.findByIdAndUpdate(user._id, {
    $set: { phone: user.pendingPhone },
    $unset: { pendingPhone: 1, phoneVerificationTokenHash: 1, phoneVerificationExpiresAt: 1 },
  });

  return { message: "Phone changed" };
}

/** Deactivate an account (sets status to deactivated, revokes all sessions). */
export async function deactivateAccount(userId: string, password: string) {
  const user = await findUserByIdWithPassword(new Types.ObjectId(userId));
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  await UserModel.findByIdAndUpdate(user._id, { accountStatus: "deactivated" });
  await SessionModel.updateMany({ userId: user._id }, { revokedAt: new Date() });

  return { message: "Account deactivated" };
}

/** Delete an account and all associated data. */
export async function deleteAccount(userId: string, password: string) {
  const user = await findUserByIdWithPassword(new Types.ObjectId(userId));
  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  await UserModel.findByIdAndDelete(user._id);
  await SessionModel.deleteMany({ userId: user._id });

  return { message: "Account deleted" };
}

/** Return the authenticated user's current profile. */
export async function getCurrentUser(userId: string) {
  const user = await UserModel.findById(new Types.ObjectId(userId)).lean();
  if (!user) {
    throw AppError.unauthorized("Unknown user");
  }
  return { user: serializeUser(user) };
}
