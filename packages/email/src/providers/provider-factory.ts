import type { EmailProvider } from './email-provider.interface';
import { AwsSesProvider } from './ses/ses.provider';
import { SmtpProvider } from './smtp/smtp.provider';
import { StubEmailProvider } from './stub-email-provider';
import type {
  EmailProviderType,
  AwsSesCredentials,
  SmtpCredentials,
} from '../types';

export class EmailProviderFactory {
  /**
   * Instantiates the appropriate EmailProvider implementation based on type and credentials.
   */
  static create(
    type: EmailProviderType | 'STUB',
    credentials: Record<string, unknown> | any,
  ): EmailProvider {
    switch (type) {
      case 'AWS_SES':
        return new AwsSesProvider(credentials as AwsSesCredentials);
      case 'SMTP':
        return new SmtpProvider(credentials as SmtpCredentials);
      case 'STUB':
        return new StubEmailProvider();
      default:
        throw new Error(`Unsupported email provider type: ${type}`);
    }
  }
}
