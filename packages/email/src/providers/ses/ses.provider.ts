import {
  SESv2Client,
  SendEmailCommand,
  GetAccountCommand,
  CreateEmailIdentityCommand,
  GetEmailIdentityCommand,
  PutEmailIdentityMailFromAttributesCommand,
} from "@aws-sdk/client-sesv2";
import type {
  DomainDnsRecord,
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from "../email-provider.interface";
import type { AwsSesCredentials } from "../../types";
import { htmlToPlainText } from "../../utils/email-content.utils";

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

  async getExpectedDnsRecords(
    domain: string,
    mailFromSubdomain = "bounce",
  ): Promise<DomainDnsRecord[]> {
    const buildMailFromRecords = (sub: string): DomainDnsRecord[] => {
      const fqdn = `${sub}.${domain}`;
      return [
        {
          type: "MX",
          hostname: fqdn,
          value: `10 feedback-smtp.${this.credentials.region}.amazonses.com`,
          purpose: "MAIL_FROM",
          required: false,
          status: "PENDING",
        },
        {
          type: "TXT",
          hostname: fqdn,
          value: '"v=spf1 include:amazonses.com ~all"',
          purpose: "MAIL_FROM",
          required: false,
          status: "PENDING",
        },
      ];
    };

    try {
      const getCommand = new GetEmailIdentityCommand({
        EmailIdentity: domain,
      });
      const identity = await this.client.send(getCommand);

      const records: DomainDnsRecord[] = [];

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

      const activeMailFrom = identity.MailFromAttributes?.MailFromDomain;
      const effectiveSubdomain =
        activeMailFrom && activeMailFrom.endsWith(`.${domain}`)
          ? activeMailFrom.slice(0, activeMailFrom.length - domain.length - 1)
          : mailFromSubdomain;
      records.push(...buildMailFromRecords(effectiveSubdomain));

      return records;
    } catch (getErr: any) {
      if (
        getErr.name === "NotFoundException" ||
        getErr.$metadata?.httpStatusCode === 404
      ) {
        const createCommand = new CreateEmailIdentityCommand({
          EmailIdentity: domain,
        });
        const created = await this.client.send(createCommand);

        const records: DomainDnsRecord[] = [];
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
        records.push(...buildMailFromRecords(mailFromSubdomain));
        return records;
      }
      throw getErr;
    }
  }

  /**
   * Configures an AWS SES Custom MAIL FROM subdomain for strict SPF alignment.
   */
  /**
   * Configure a Custom MAIL FROM subdomain for the SES domain identity.
   * Accepts either a bare DNS label (e.g. "bounce") or a full subdomain FQDN.
   */
  async configureMailFrom(domain: string, mailFromSubdomain = "bounce") {
    const normalizedDomain = domain.trim().toLowerCase().replace(/\.$/, "");
    const normalizedInput = (mailFromSubdomain || "bounce").trim().toLowerCase().replace(/\.$/, "");
    const domainSuffix = `.${normalizedDomain}`;
    const rawSub = normalizedInput.endsWith(domainSuffix)
      ? normalizedInput.slice(0, -domainSuffix.length)
      : normalizedInput;
    const cleanSub =
      rawSub.replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "") || "bounce";
    const mailFromDomain = `${cleanSub}.${normalizedDomain}`;
    try {
      await this.client.send(
        new PutEmailIdentityMailFromAttributesCommand({
          EmailIdentity: normalizedDomain,
          MailFromDomain: mailFromDomain,
          BehaviorOnMxFailure: "USE_DEFAULT_VALUE",
        }),
      );
      const records = await this.getExpectedDnsRecords(normalizedDomain, cleanSub);
      return {
        success: true,
        mailFromDomain,
        records: records.filter((r) => r.purpose === "MAIL_FROM"),
      };
    } catch (error) {
      return {
        success: false,
        mailFromDomain,
        error: error instanceof Error ? error.message : "Failed to configure Custom MAIL FROM",
      };
    }
  }

  /**
   * Fetches live SES verification, DKIM, and MAIL FROM attributes for a domain.
   */
  async getDomainStatus(domain: string) {
    const identity = await this.client.send(
      new GetEmailIdentityCommand({ EmailIdentity: domain }),
    );
    return {
      verifiedForSending: Boolean(identity.VerifiedForSendingStatus),
      dkimStatus: identity.DkimAttributes?.Status || "PENDING",
      mailFromDomain: identity.MailFromAttributes?.MailFromDomain,
      mailFromStatus: identity.MailFromAttributes?.MailFromDomainStatus,
    };
  }

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const plainText = options.text?.trim() || htmlToPlainText(options.html);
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
              ...(plainText
                ? {
                    Text: {
                      Data: plainText,
                      Charset: "UTF-8",
                    },
                  }
                : {}),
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
      // 0. If the parent domain is already verified for sending in AWS SES,
      // all addresses under that domain are authorized without a confirmation link.
      const domain = email.includes("@")
        ? email.substring(email.lastIndexOf("@") + 1).trim().toLowerCase()
        : "";
      if (domain) {
        try {
          const domainIdentity = await this.client.send(
            new GetEmailIdentityCommand({
              EmailIdentity: domain,
            }),
          );
          if (
            domainIdentity.VerifiedForSendingStatus === true ||
            domainIdentity.VerificationStatus === "SUCCESS"
          ) {
            return {
              success: true,
              status: "VERIFIED",
              message:
                "Email identity is verified via domain verification in AWS SES.",
            };
          }
        } catch {
          // Domain not verified or not found; fall back to individual email identity
        }
      }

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
