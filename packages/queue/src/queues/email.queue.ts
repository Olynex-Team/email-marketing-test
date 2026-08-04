export const EMAIL_QUEUE_NAME = 'email';

export enum EmailJobActions {
  SEND_CAMPAIGN = 'email-send',
  SEND_TRANSACTIONAL = 'email-send-transactional',
  SEND_CAMPAIGN_CHUNK = 'email-send-campaign-chunk',
  SEND_TEST_EMAIL = 'email-send-test',
}

/** Legacy payload — kept for backwards compatibility */
export interface SendCampaignPayload {
  campaignId: string;
  contactIds: string[];
}

/** Payload for chunked campaign sending via the worker */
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
