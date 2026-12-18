import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rate-limit.middleware.js";
import {
  registerController,
  loginController,
  logoutController,
  refreshController,
  verifyEmailController,
  resendVerificationController,
  requestPasswordResetController,
  resetPasswordController,
  changePasswordController,
  requestEmailChangeController,
  confirmEmailChangeController,
  requestPhoneChangeController,
  confirmPhoneChangeController,
  deactivateAccountController,
  deleteAccountController,
  meController,
} from "../controllers/auth.controller.js";

export const authRouter = Router();

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/** Credential guessing is the expensive risk: keep this one tight (per IP). */
const credentialRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 15,
});

/** Token-driven public endpoints (verification/reset links). */
const authRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 30,
});

// Public auth endpoints
authRouter.post("/register", authRateLimit.middleware, registerController);
authRouter.post("/login", credentialRateLimit.middleware, loginController);
authRouter.post("/refresh", refreshController);
authRouter.post("/logout", logoutController);
authRouter.post("/verify-email", authRateLimit.middleware, verifyEmailController);
authRouter.post("/resend-verification", authRateLimit.middleware, resendVerificationController);
authRouter.post("/password/reset-request", credentialRateLimit.middleware, requestPasswordResetController);
authRouter.post("/password/reset", credentialRateLimit.middleware, resetPasswordController);
authRouter.post("/email/change/confirm", confirmEmailChangeController);
authRouter.post("/phone/change/confirm", confirmPhoneChangeController);

// Protected account endpoints
authRouter.get("/me", requireAuth, meController);
authRouter.post("/password/change", credentialRateLimit.middleware, requireAuth, changePasswordController);
authRouter.post("/email/change/request", requireAuth, requestEmailChangeController);
authRouter.post("/phone/change/request", requireAuth, requestPhoneChangeController);
authRouter.post("/account/deactivate", credentialRateLimit.middleware, requireAuth, deactivateAccountController);
authRouter.post("/account/delete", credentialRateLimit.middleware, requireAuth, deleteAccountController);
