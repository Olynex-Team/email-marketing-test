export type EmailProviderType = "AWS_SES" | "SMTP";

export type EmailProviderStatus = "ACTIVE" | "DISABLED" | "ERROR";

export type SenderIdentityStatus =
  | "PENDING"
  | "VERIFIED"
  | "FAILED"
  | "DISABLED";

export interface AwsSesCredentials {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  configurationSet?: string;
  endpointOverride?: string;
}

export interface SmtpCredentials {
  host: string;
  port: number;
  username: string;
  password?: string;
  secure?: boolean; // true for 465, false for other ports
  ignoreTls?: boolean;
}

export type DecryptedCredentials =
  | { type: "AWS_SES"; credentials: AwsSesCredentials }
  | { type: "SMTP"; credentials: SmtpCredentials };

export interface MaskedAwsSesCredentials {
  region: string;
  accessKeyId: string;
  secretAccessKey: string; // e.g. "••••••••"
  configurationSet?: string;
  endpointOverride?: string;
}

export interface MaskedSmtpCredentials {
  host: string;
  port: number;
  username: string;
  hasPassword?: boolean;
  secure?: boolean;
  ignoreTls?: boolean;
}

export type MaskedCredentials =
  | { type: "AWS_SES"; credentials: MaskedAwsSesCredentials }
  | { type: "SMTP"; credentials: MaskedSmtpCredentials };

export interface TestConnectionResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  error?: string;
}

export interface VerifySenderIdentityResult {
  success: boolean;
  status: SenderIdentityStatus;
  message?: string;
  error?: string;
}

export interface EmailSendOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  previewText?: string;
  from?: string;
  replyTo?: string;
  messageId?: string;
  headers?: Record<string, string>;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}
