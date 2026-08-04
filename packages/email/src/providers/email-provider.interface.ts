import type {
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from '../types';

export {
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
};

/**
 * Injection token for the email provider in NestJS DI.
 */
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

/**
 * Email provider contract.
 * All concrete providers (AWS SES, SMTP, Stub) implement this interface.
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

  /**
   * Verifies or checks the verification status of a sender email identity.
   */
  verifySenderIdentity(email: string): Promise<VerifySenderIdentityResult>;
}
