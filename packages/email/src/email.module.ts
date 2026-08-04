import { DynamicModule, Module, type Type } from '@nestjs/common';
import { EmailService } from './email.service';
import {
  EMAIL_PROVIDER,
  type EmailProvider,
} from './providers/email-provider.interface';
import { StubEmailProvider } from './providers/stub-email-provider';

/**
 * EmailModule — NestJS dynamic module for email sending.
 *
 * Usage:
 *   EmailModule.forRoot()                    → uses StubEmailProvider
 *   EmailModule.forRoot(ResendProvider)      → uses Resend
 *   EmailModule.forRoot(SmtpProvider)        → uses SMTP
 */
@Module({})
export class EmailModule {
  static forRoot(providerClass?: Type<EmailProvider>): DynamicModule {
    const Provider = providerClass || StubEmailProvider;

    return {
      module: EmailModule,
      providers: [
        {
          provide: EMAIL_PROVIDER,
          useClass: Provider,
        },
        EmailService,
      ],
      exports: [EmailService],
      global: true,
    };
  }
}
