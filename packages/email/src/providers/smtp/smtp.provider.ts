import nodemailer, { type Transporter } from "nodemailer";
import type {
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from "../email-provider.interface";
import type { SmtpCredentials } from "../../types";
import { htmlToPlainText } from "../../utils/email-content.utils";

export class SmtpProvider implements EmailProvider {
  private readonly transporter: Transporter;

  constructor(private readonly credentials: SmtpCredentials) {
    if (!credentials.host || !credentials.port) {
      throw new Error("SMTP provider requires host and port");
    }

    const isSecure =
      credentials.secure !== undefined
        ? credentials.secure
        : credentials.port === 465;

    this.transporter = nodemailer.createTransport({
      host: credentials.host,
      port: credentials.port,
      secure: isSecure,
      auth:
        credentials.username && credentials.password
          ? {
              user: credentials.username,
              pass: credentials.password,
            }
          : undefined,
      tls: {
        rejectUnauthorized: !credentials.ignoreTls,
      },
    });
  }

  getCapabilities() {
    return {
      supportsDkimGeneration: false,
      supportsCustomMailFrom: false,
      supportsProviderVerification: true,
    };
  }

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const plainText = options.text?.trim() || htmlToPlainText(options.html);
      const info = await this.transporter.sendMail({
        from: options.from || "noreply@example.com",
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: plainText || undefined,
        replyTo: options.replyTo,
        headers: options.headers,
      });

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown SMTP send error";
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async testConnection(): Promise<TestConnectionResult> {
    const startTime = Date.now();
    try {
      await this.transporter.verify();
      const latencyMs = Date.now() - startTime;

      return {
        success: true,
        message: `Successfully connected to SMTP server at ${this.credentials.host}:${this.credentials.port}`,
        latencyMs,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to connect to SMTP server";
      return {
        success: false,
        message: "SMTP connection test failed",
        error: errorMessage,
      };
    }
  }

  async verifySenderIdentity(
    email: string,
  ): Promise<VerifySenderIdentityResult> {
    try {
      await this.transporter.verify();
      return {
        success: true,
        status: "VERIFIED",
        message: `SMTP transport verified for sender address ${email}.`,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "SMTP verification failed";
      return {
        success: false,
        status: "FAILED",
        error: errorMessage,
        message: "Failed to verify SMTP sender identity.",
      };
    }
  }
}
