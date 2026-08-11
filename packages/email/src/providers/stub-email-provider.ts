import { Injectable, Logger } from "@nestjs/common";
import type {
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from "./email-provider.interface";

/**
 * StubEmailProvider — for development and testing.
 * Logs email sending attempts without making network requests.
 */
@Injectable()
export class StubEmailProvider implements EmailProvider {
  private readonly logger = new Logger(StubEmailProvider.name);

  getCapabilities() {
    return {
      supportsDkimGeneration: false,
      supportsCustomMailFrom: false,
      supportsProviderVerification: true,
    };
  }

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    const fakeMessageId = `stub-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    this.logger.log(
      `[STUB EMAIL] To: ${options.to} | Subject: "${options.subject}" | ID: ${fakeMessageId}`,
    );

    return {
      success: true,
      messageId: fakeMessageId,
    };
  }

  async testConnection(): Promise<TestConnectionResult> {
    return {
      success: true,
      message: "Stub email provider connection is healthy",
      latencyMs: 1,
    };
  }

  async verifySenderIdentity(
    email: string,
  ): Promise<VerifySenderIdentityResult> {
    this.logger.log(`[STUB EMAIL] Verifying sender identity: ${email}`);
    return {
      success: true,
      status: "VERIFIED",
      message: `Stub sender identity verified for ${email}`,
    };
  }
}
