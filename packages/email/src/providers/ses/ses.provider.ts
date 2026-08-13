import {
  SESv2Client,
  SendEmailCommand,
  GetAccountCommand,
  CreateEmailIdentityCommand,
  GetEmailIdentityCommand,
} from "@aws-sdk/client-sesv2";
import type {
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from "../email-provider.interface";
import type { AwsSesCredentials } from "../../types";

export class AwsSesProvider implements EmailProvider {
  private readonly client: SESv2Client;
  private readonly configurationSet?: string;

  constructor(private readonly credentials: AwsSesCredentials) {
    if (
      !credentials.region ||
      !credentials.accessKeyId ||
      !credentials.secretAccessKey
    ) {
      throw new Error(
        "AWS SES requires region, accessKeyId, and secretAccessKey",
      );
    }

    this.configurationSet = credentials.configurationSet;

    this.client = new SESv2Client({
      region: credentials.region,
      credentials: {
        accessKeyId: credentials.accessKeyId,
        secretAccessKey: credentials.secretAccessKey,
      },
      endpoint: credentials.endpointOverride || undefined,
    });
  }

  getCapabilities() {
    return {
      supportsDkimGeneration: true,
      supportsCustomMailFrom: true,
      supportsProviderVerification: true,
    };
  }

  async getExpectedDnsRecords(domain: string) {
    try {
      const getCommand = new GetEmailIdentityCommand({
        EmailIdentity: domain,
      });
      const identity = await this.client.send(getCommand);

      const records = [];

      if (identity.DkimAttributes?.Tokens) {
        for (const token of identity.DkimAttributes.Tokens) {
          records.push({
            type: "CNAME",
            hostname: `${token}._domainkey.${domain}`,
            value: `${token}.dkim.amazonses.com`,
            purpose: "DKIM",
            required: true,
            status: "PENDING",
          });
        }
      }

      return records;
    } catch (getErr: any) {
      if (
        getErr.name === "NotFoundException" ||
        getErr.$metadata?.httpStatusCode === 404
      ) {
        // If it doesn't exist, try to create it so we can get DKIM tokens
        const createCommand = new CreateEmailIdentityCommand({
          EmailIdentity: domain,
        });
        const created = await this.client.send(createCommand);

        const records = [];
        if (created.DkimAttributes?.Tokens) {
          for (const token of created.DkimAttributes.Tokens) {
            records.push({
              type: "CNAME",
              hostname: `${token}._domainkey.${domain}`,
              value: `${token}.dkim.amazonses.com`,
              purpose: "DKIM",
              required: true,
              status: "PENDING",
            });
          }
        }
        return records;
      }
      throw getErr;
    }
  }

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const command = new SendEmailCommand({
        FromEmailAddress: options.from || "noreply@example.com",
        Destination: {
          ToAddresses: [options.to],
        },
        ReplyToAddresses: options.replyTo ? [options.replyTo] : undefined,
        Content: {
          Simple: {
            Subject: {
              Data: options.subject,
              Charset: "UTF-8",
            },
            Body: {
              Html: {
                Data: options.html,
                Charset: "UTF-8",
              },
            },
            Headers: options.headers
              ? Object.entries(options.headers).map(([Name, Value]) => ({
                  Name,
                  Value,
                }))
              : undefined,
          },
        },
        ConfigurationSetName: this.configurationSet || undefined,
      });

      const response = await this.client.send(command);

      return {
        success: true,
        messageId: response.MessageId,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown AWS SES error";
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async testConnection(): Promise<TestConnectionResult> {
    const startTime = Date.now();
    try {
      const command = new GetAccountCommand({});
      await this.client.send(command);
      const latencyMs = Date.now() - startTime;

      return {
        success: true,
        message: `Successfully connected to AWS SES in region ${this.credentials.region}`,
        latencyMs,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to connect to AWS SES";
      return {
        success: false,
        message: "AWS SES connection test failed",
        error: errorMessage,
      };
    }
  }

  async verifySenderIdentity(
    email: string,
  ): Promise<VerifySenderIdentityResult> {
    try {
      // 1. Check if the identity already exists and check its status
      try {
        const getCommand = new GetEmailIdentityCommand({
          EmailIdentity: email,
        });
        const identity = await this.client.send(getCommand);

        if (identity.VerificationStatus === "SUCCESS") {
          return {
            success: true,
            status: "VERIFIED",
            message: "Email identity is verified in AWS SES.",
          };
        }

        if (identity.VerificationStatus === "FAILED") {
          return {
            success: false,
            status: "FAILED",
            message: "AWS SES verification failed for this email address.",
          };
        }

        return {
          success: true,
          status: "PENDING",
          message:
            "Verification is pending. AWS SES sent a confirmation email to this address.",
        };
      } catch (getErr: any) {
        // If identity does not exist in SES, create it to trigger verification email
        if (
          getErr.name === "NotFoundException" ||
          getErr.$metadata?.httpStatusCode === 404
        ) {
          const createCommand = new CreateEmailIdentityCommand({
            EmailIdentity: email,
          });
          await this.client.send(createCommand);

          return {
            success: true,
            status: "PENDING",
            message:
              "Verification initiated. AWS SES has dispatched a confirmation email to this address.",
          };
        }

        throw getErr;
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "AWS SES sender verification failed";
      return {
        success: false,
        status: "FAILED",
        error: errorMessage,
        message: "Failed to verify sender identity with AWS SES.",
      };
    }
  }
}
