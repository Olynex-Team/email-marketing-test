/**
 * EmailProvider Interface
 *
 * All email sending in the platform routes through this abstraction.
 * Business modules never depend on a concrete provider.
 *
 * Future providers: Resend, SES, SMTP, Postmark
 */

export interface EmailSendOptions {
  /** Recipient email address */
  to: string;
  /** Email subject line */
  subject: string;
  /** Compiled HTML email body */
  html: string;
  /** Preview/preheader text */
  previewText?: string;
  /** Sender email address (e.g. noreply@example.com) */
  from?: string;
  /** Reply-to address */
  replyTo?: string;
  /** Unique message identifier for tracking */
  messageId?: string;
}

export interface EmailSendResult {
  /** Whether the send was accepted by the provider */
  success: boolean;
  /** Provider-assigned message ID */
  messageId?: string;
  /** Error description if sending failed */
  error?: string;
}

/**
 * Injection token for the email provider.
 * Used with NestJS DI to swap implementations.
 */
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

/**
 * Email provider contract.
 * Implement this interface for each email provider.
 */
export interface EmailProvider {
  sendEmail(options: EmailSendOptions): Promise<EmailSendResult>;
}
