import {
  SESv2Client,
  SendEmailCommand,
  GetAccountCommand,
} from '@aws-sdk/client-sesv2';
import type {
  EmailProvider,
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
} from '../email-provider.interface';
import type { AwsSesCredentials } from '../../types';

export class AwsSesProvider implements EmailProvider {
  private readonly client: SESv2Client;
  private readonly configurationSet?: string;

  constructor(private readonly credentials: AwsSesCredentials) {
    if (!credentials.region || !credentials.accessKeyId || !credentials.secretAccessKey) {
      throw new Error('AWS SES requires region, accessKeyId, and secretAccessKey');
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

  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const command = new SendEmailCommand({
        FromEmailAddress: options.from || 'noreply@example.com',
        Destination: {
          ToAddresses: [options.to],
        },
        ReplyToAddresses: options.replyTo ? [options.replyTo] : undefined,
        Content: {
          Simple: {
            Subject: {
              Data: options.subject,
              Charset: 'UTF-8',
            },
            Body: {
              Html: {
                Data: options.html,
                Charset: 'UTF-8',
              },
            },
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
        error instanceof Error ? error.message : 'Unknown AWS SES error';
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
        error instanceof Error ? error.message : 'Failed to connect to AWS SES';
      return {
        success: false,
        message: 'AWS SES connection test failed',
        error: errorMessage,
      };
    }
  }
}
