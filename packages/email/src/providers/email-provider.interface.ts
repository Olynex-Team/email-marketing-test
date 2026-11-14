import type {
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
} from "../types";

export {
  EmailSendOptions,
  EmailSendResult,
  TestConnectionResult,
  VerifySenderIdentityResult,
};

export interface ProviderCapabilities {
  supportsDkimGeneration: boolean;
  supportsCustomMailFrom: boolean;
  supportsProviderVerification: boolean;
}

export interface DomainDnsRecord {
  type: string;
  hostname: string;
  value: string;
  purpose: string;
  required: boolean;
  status: string; // 'VERIFIED' | 'MISSING' | 'INVALID' | 'PARTIAL' | 'ERROR'
}

/**
 * Injection token for the email provider in NestJS DI.
 */
export const EMAIL_PROVIDER = Symbol("EMAIL_PROVIDER");

/**
 * Email provider contract.
 * All concrete providers (AWS SES, SMTP, Stub) implement this interface.
 */
export interface EmailProvider {
  /**
   * Returns the capabilities supported by this provider.
   */
  getCapabilities(): ProviderCapabilities;

  /**
   * Sends a single email using the configured provider transport.
   */
  sendEmail(options: EmailSendOptions): Promise<EmailSendResult>;

  /**
   * Verifies transport connectivity, credentials, and handshake.
   */
  testConnection(): Promise<TestConnectionResult>;

  /**
   * Verifies or checks the verification status of a sender email identity.
   */
  verifySenderIdentity(email: string): Promise<VerifySenderIdentityResult>;

  /**
   * Optional: Fetches expected DNS records required for domain verification/authentication.
   */
  getExpectedDnsRecords?(domain: string, mailFromSubdomain?: string): Promise<DomainDnsRecord[]>;

  /**
   * Optional: Configures a Custom MAIL FROM subdomain for aligned SPF/bounce handling.
   */
  configureMailFrom?(
    domain: string,
    mailFromSubdomain?: string,
  ): Promise<{
    success: boolean;
    mailFromDomain?: string;
    records?: DomainDnsRecord[];
    error?: string;
  }>;

  /**
   * Optional: Inspects provider-side domain verification and Custom MAIL FROM status.
   */
  getDomainStatus?(domain: string): Promise<{
    verifiedForSending: boolean;
    dkimStatus: string;
    mailFromDomain?: string;
    mailFromStatus?: string;
  }>;
}
