export const WEBHOOK_QUEUE_NAME = 'webhook';
export const WEBHOOK_DLQ_NAME = 'webhook-dlq';

export enum WebhookJobActions {
  PROCESS_EVENTS = 'webhook-process-events',
  DEAD_LETTER_EVENT = 'webhook-dead-letter-event',
}

export interface WebhookRawEventPayload {
  provider: 'AWS_SES' | 'POSTMARK' | 'RESEND' | string;
  providerEventId?: string;
  providerMessageId?: string;
  type: string;
  recipientEmail?: string;
  occurredAt: string; // ISO string
  metadata?: Record<string, any>;
  accountId?: string;
}

export interface ProcessWebhookEventsPayload {
  provider: 'AWS_SES' | 'POSTMARK' | 'RESEND' | string;
  accountId?: string;
  receivedAt: string;
  events: WebhookRawEventPayload[];
}

export interface DeadLetterWebhookPayload {
  provider: string;
  accountId?: string;
  event: WebhookRawEventPayload;
  error: string;
  failedAt: string;
}
