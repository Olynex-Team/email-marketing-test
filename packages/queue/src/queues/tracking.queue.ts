export const TRACKING_QUEUE_NAME = "tracking";
export const TRACKING_DLQ_NAME = "tracking-dlq";

export enum TrackingJobActions {
  PROCESS_EVENTS = "tracking-process-events",
  DEAD_LETTER_EVENT = "tracking-dead-letter-event",
}

export interface ProcessTrackingEventsPayload {
  accountId: string;
  events: Array<{
    token?: string;
    type: string;
    contactId?: string;
    campaignId?: string;
    campaignRecipientId?: string;
    senderIdentityId?: string;
    providerId?: string;
    targetUrl?: string; // For CLICKED
    source?: string; // e.g. 'WEB_FORM', 'SYSTEM', 'WEBHOOK'
    metadata?: Record<string, any>; // IP, UserAgent, formId, etc.
    occurredAt: string; // ISO string
  }>;
}

export interface DeadLetterTrackingPayload {
  accountId?: string;
  event: any;
  error: string;
  failedAt: string;
}
