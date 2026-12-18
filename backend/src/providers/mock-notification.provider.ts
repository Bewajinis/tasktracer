import { NotificationProvider } from "./notification.provider.js";

/**
 * Development-safe mock notification provider.
 *
 * Logs that a message would be sent but never actually delivers anything.
 * Safe to use before a real provider is configured.
 */
export class MockNotificationProvider implements NotificationProvider {
  async sendVerificationEmail(email: string, token: string): Promise<void> {
    console.log(
      `[MOCK] Verification email to ${email}: token=${token}`,
    );
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    console.log(
      `[MOCK] Password reset email to ${email}: token=${token}`,
    );
  }

  async sendVerificationSms(phone: string, token: string): Promise<void> {
    console.log(
      `[MOCK] Verification SMS to ${phone}: token=${token}`,
    );
  }
}
