import { Injectable, Inject, Logger } from "@nestjs/common";
import {
  EMAIL_PROVIDER,
  type EmailProvider,
  type EmailSendOptions,
  type EmailSendResult,
} from "./providers/email-provider.interface";

/**
 * EmailService — the single entry point for sending emails.
 *
 * Delegates to the injected EmailProvider.
 * Queue workers and background jobs use this service.
 * Business modules never call providers directly.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @Inject(EMAIL_PROVIDER) private readonly provider: EmailProvider,
  ) {}

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const result = await this.provider.sendEmail(options);

      if (!result.success) {
        this.logger.warn(
          `Email send failed → to: ${options.to} | error: ${result.error}`,
        );
      }

      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown email send error";

      this.logger.error(
        `Email send exception → to: ${options.to} | error: ${message}`,
      );

      return {
        success: false,
        error: message,
      };
    }
  }
}
