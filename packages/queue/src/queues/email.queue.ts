export const EMAIL_QUEUE_NAME = 'email';

export enum EmailJobActions {
  SEND_CAMPAIGN = 'email-send',
  SEND_TRANSACTIONAL = 'email-send-transactional',
}

export interface SendCampaignPayload {
  campaignId: string;
  contactIds: string[];
}
