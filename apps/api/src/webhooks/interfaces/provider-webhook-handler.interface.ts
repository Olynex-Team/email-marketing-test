import { NormalizedEvent } from '../dto/normalized-event.dto';

export interface WebhookRequestContext {
  headers: Record<string, string | string[] | undefined>;
  rawBody?: string | Buffer;
  body: any;
  accountId?: string;
  query?: Record<string, any>;
}

export interface VerificationResult {
  isValid: boolean;
  reason?: string;
  /** If the webhook is a protocol control message (e.g. AWS SNS SubscriptionConfirmation) that was handled */
  isControlMessage?: boolean;
  controlResponse?: any;
}

export interface ProviderWebhookHandler {
  /** Unique provider identifier e.g. "AWS_SES", "POSTMARK", "RESEND" */
  readonly providerName: string;

  /**
   * Verify signature, headers, certificate or secret authenticity
   */
  verify(
    context: WebhookRequestContext,
  ): Promise<VerificationResult> | VerificationResult;

  /**
   * Normalize provider payload into standard platform NormalizedEvent list
   */
  normalize(
    context: WebhookRequestContext,
  ): Promise<NormalizedEvent[]> | NormalizedEvent[];
}
