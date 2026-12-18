/**
 * Notification provider interface (blueprint §4).
 *
 * No provider-specific assumptions are made. A mock adapter is used in
 * development until a real email/SMS provider is configured. Never claim
 * delivery that did not happen.
 */
export interface NotificationProvider {
  sendVerificationEmail(email: string, token: string): Promise<void>;
  sendPasswordResetEmail(email: string, token: string): Promise<void>;
  sendVerificationSms(phone: string, token: string): Promise<void>;
}
