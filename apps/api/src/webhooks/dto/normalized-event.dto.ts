import { TrackingEventType } from '@repo/database';

export interface NormalizedEvent {
  /** Provider identifier */
  provider: 'AWS_SES' | 'POSTMARK' | 'RESEND' | string;

  /** Unique ID of the event in the provider's system (for deduplication / replay check) */
  providerEventId?: string;

  /** Message identifier assigned by provider on original send */
  providerMessageId?: string;

  /** Standard normalized platform event type */
  type: TrackingEventType;

  /** Recipient email address */
  recipientEmail?: string;

  /** Timestamp when event occurred on provider side */
  occurredAt: Date;

  /** Diagnostic, bounce reason, error, or context metadata */
  metadata?: Record<string, any>;

  /** Optional explicit tenant account ID if scoped URL was used */
  accountId?: string;
}

export interface WebhookProcessingResult {
  success: boolean;
  message?: string;
  provider: string;
  processedCount: number;
  enqueued: boolean;
  ignoredCount?: number;
}
