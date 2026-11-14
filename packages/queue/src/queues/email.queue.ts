export const EMAIL_QUEUE_NAME = "email";
export const CAMPAIGN_EMAIL_QUEUE_NAME = "campaign-email";

export enum EmailJobActions {
  SEND_CAMPAIGN = "email-send",
  SEND_TRANSACTIONAL = "email-send-transactional",
  SEND_CAMPAIGN_CHUNK = "email-send-campaign-chunk",
  SEND_CAMPAIGN_EMAIL = "email-send-campaign-email",
  SEND_TEST_EMAIL = "email-send-test",
  SEND_AUTOMATION_EMAIL = "email-send-automation",
}

/** Payload for 1:1 automation workflow email delivery */
export interface SendAutomationEmailPayload {
  executionId: string;
  nodeId: string;
  accountId: string;
  contactId: string;
  templateId?: string;
  subject?: string;
  html?: string;
  senderIdentityId?: string;
}

/** Legacy payload — kept for backwards compatibility */
export interface SendCampaignPayload {
  campaignId: string;
  contactIds: string[];
}

/** Payload for single-recipient campaign email delivery */
export interface SendCampaignEmailPayload {
  campaignId: string;
  accountId: string;
  campaignRecipientId: string;
}

/** Payload for chunked campaign sending via the worker (Deprecated) */
export interface SendCampaignChunkPayload {
  campaignId: string;
  accountId: string;
  chunkIndex: number;
  chunkSize: number;
  recipientIds: string[];
}

/** Payload for sending a test email without changing campaign status */
export interface SendTestEmailPayload {
  campaignId: string;
  accountId: string;
  testEmail: string;
}

/** Payload for sending a transactional email */
export interface SendTransactionalEmailPayload {
  transactionalEmailId: string;
  messageId: string;
  accountId: string;
  senderIdentityId: string;
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  previewText?: string;
  trackOpens?: boolean;
  trackClicks?: boolean;
}
