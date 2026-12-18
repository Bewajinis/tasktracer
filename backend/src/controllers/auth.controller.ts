import type { Request, Response } from "express";
import { validate } from "../utils/validate.js";
import { success } from "../utils/response.js";
import { setAuthCookies, clearAuthCookies } from "../utils/cookies.js";
import { env } from "../config/env.js";
import { AppError } from "../types/errors.js";
import { getAuth } from "../utils/get-auth.js";
import { serializeUser } from "../serializers/user.serializer.js";
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  changePasswordSchema,
  requestEmailChangeSchema,
  confirmEmailChangeSchema,
  requestPhoneChangeSchema,
  confirmPhoneChangeSchema,
  deactivateAccountSchema,
  deleteAccountSchema,
} from "../validators/auth.validators.js";
import * as authService from "../services/auth.service.js";

function getRefreshToken(req: Request): string {
  const token = req.cookies?.[env.REFRESH_COOKIE_NAME];
  if (!token || typeof token !== "string") {
    throw AppError.unauthorized("Missing refresh token");
  }
  return token;
}

export async function registerController(req: Request, res: Response): Promise<void> {
  const input = validate(registerSchema, req.body);
  const result = await authService.register(input);
  res.status(201).json(success("Registration successful. Please verify your email.", {
    user: serializeUser(result.user),
  }));
}

export async function loginController(req: Request, res: Response): Promise<void> {
  const input = validate(loginSchema, req.body);
  const result = await authService.login(input);
  setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
  res.status(200).json(success("Logged in", { user: serializeUser(result.user) }));
}

export async function logoutController(req: Request, res: Response): Promise<void> {
  const refreshToken = getRefreshToken(req);
  const result = await authService.logout(refreshToken);
  clearAuthCookies(res);
  res.status(200).json(success(result.message));
}

export async function refreshController(req: Request, res: Response): Promise<void> {
  const refreshToken = getRefreshToken(req);
  const result = await authService.refresh(refreshToken);
  setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
  res.status(200).json(success("Session refreshed"));
}

export async function verifyEmailController(req: Request, res: Response): Promise<void> {
  const input = validate(verifyEmailSchema, req.body);
  const result = await authService.verifyEmail(input.token);
  res.status(200).json(success(result.message));
}

export async function resendVerificationController(req: Request, res: Response): Promise<void> {
  const input = validate(resendVerificationSchema, req.body);
  const result = await authService.resendVerification(input.email);
  res.status(200).json(success(result.message));
}

export async function requestPasswordResetController(req: Request, res: Response): Promise<void> {
  const input = validate(requestPasswordResetSchema, req.body);
  const result = await authService.requestPasswordReset(input.email);
  res.status(200).json(success(result.message));
}

export async function resetPasswordController(req: Request, res: Response): Promise<void> {
  const input = validate(resetPasswordSchema, req.body);
  const result = await authService.resetPassword(input.token, input.newPassword);
  res.status(200).json(success(result.message));
}

export async function changePasswordController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = validate(changePasswordSchema, req.body);
  const result = await authService.changePassword(userId.toString(), input);
  clearAuthCookies(res);
  res.status(200).json(success(result.message));
}

export async function requestEmailChangeController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = validate(requestEmailChangeSchema, req.body);
  const result = await authService.requestEmailChange(userId.toString(), input);
  res.status(200).json(success(result.message));
}

export async function confirmEmailChangeController(req: Request, res: Response): Promise<void> {
  const input = validate(confirmEmailChangeSchema, req.body);
  const result = await authService.confirmEmailChange(input.token);
  res.status(200).json(success(result.message));
}

export async function requestPhoneChangeController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = validate(requestPhoneChangeSchema, req.body);
  const result = await authService.requestPhoneChange(userId.toString(), input);
  res.status(200).json(success(result.message));
}

export async function confirmPhoneChangeController(req: Request, res: Response): Promise<void> {
  const input = validate(confirmPhoneChangeSchema, req.body);
  const result = await authService.confirmPhoneChange(input.token);
  res.status(200).json(success(result.message));
}

export async function deactivateAccountController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = validate(deactivateAccountSchema, req.body);
  const result = await authService.deactivateAccount(userId.toString(), input.password);
  clearAuthCookies(res);
  res.status(200).json(success(result.message));
}

export async function deleteAccountController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const input = validate(deleteAccountSchema, req.body);
  const result = await authService.deleteAccount(userId.toString(), input.password);
  clearAuthCookies(res);
  res.status(200).json(success(result.message));
}

export async function meController(req: Request, res: Response): Promise<void> {
  const { userId } = getAuth(req);
  const result = await authService.getCurrentUser(userId.toString());
  res.status(200).json(success("Authenticated", { user: serializeUser(result.user) }));
}
