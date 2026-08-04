export { EmailModule } from './email.module';
export { EmailService } from './email.service';
export {
  EMAIL_PROVIDER,
  type EmailProvider,
  type EmailSendOptions,
  type EmailSendResult,
} from './providers/email-provider.interface';
export { StubEmailProvider } from './providers/stub-email-provider';
