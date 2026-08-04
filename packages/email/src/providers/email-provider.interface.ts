import type {
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
} from '../types';

export { EmailSendOptions, EmailSendResult, TestConnectionResult };

/**
 * Injection token for the email provider in NestJS DI.
 */
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

/**
 * Email provider contract.
 * All concrete providers (AWS SES, SMTP, Resend, Postmark) implement this interface.
 */
export interface EmailProvider {
  /**
   * Sends a single email using the configured provider transport.
   */
  sendEmail(options: EmailSendOptions): Promise<EmailSendResult>;

  /**
   * Verifies transport connectivity, credentials, and handshake.
   */
  testConnection(): Promise<TestConnectionResult>;
}
