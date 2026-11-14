export { EmailModule } from "./email.module";
export { EmailService } from "./email.service";
export {
  EMAIL_PROVIDER,
  type DomainDnsRecord,
  type EmailProvider,
  type EmailSendOptions,
  type EmailSendResult,
  type TestConnectionResult,
  type VerifySenderIdentityResult,
} from "./providers/email-provider.interface";
export { EmailProviderFactory } from "./providers/provider-factory";
export { AwsSesProvider } from "./providers/ses/ses.provider";
export { SmtpProvider } from "./providers/smtp/smtp.provider";
export { StubEmailProvider } from "./providers/stub-email-provider";
export {
  encryptCredentials,
  decryptCredentials,
  maskCredentials,
} from "./crypto/encryption";
export * from "./types";
// Tracking
export * from "./tracking/tracking-token.generator";
export * from "./tracking/link-rewrite.service";

// Suppressions
export * from "./suppressions/suppression.engine.interface";
export * from "./suppressions/database-suppression.engine";

// Templates & Compliance
export * from "./template-engine.service";
export * from "./crypto/unsubscribe.crypto";
export * from "./utils/email-content.utils";
