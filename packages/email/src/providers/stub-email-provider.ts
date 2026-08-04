import { Injectable, Logger } from '@nestjs/common';
import type {
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
} from './email-provider.interface';

/**
 * Stub email provider for development and testing.
 * Logs the email details to the console and returns success.
 *
 * Replace with a real provider (Resend, SES, SMTP, Postmark)
 * by swapping the provider in EmailModule.forRoot().
 */
@Injectable()
export class StubEmailProvider implements EmailProvider {
  private readonly logger = new Logger(StubEmailProvider.name);

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    const messageId = `stub-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    this.logger.log(
      `[STUB] Email sent → to: ${options.to} | subject: "${options.subject}" | from: ${options.from || 'default'} | messageId: ${messageId}`,
    );

    this.logger.debug(
      `[STUB] HTML length: ${options.html?.length || 0} chars | previewText: "${options.previewText || ''}"`,
    );

    return {
      success: true,
      messageId,
    };
  }
}
