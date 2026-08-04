export const CAMPAIGN_QUEUE_NAME = 'campaign';

export enum CampaignJobActions {
  /** Orchestrates the full send: transitions status, creates chunk jobs */
  INITIATE_SEND = 'campaign-initiate-send',
  /** Fires at the scheduled time to kick off the send */
  SCHEDULE_SEND = 'campaign-schedule-send',
}

/** Payload for initiating a campaign send */
export interface InitiateCampaignSendPayload {
  campaignId: string;
  accountId: string;
}

/** Payload for a scheduled campaign (delayed BullMQ job) */
export interface ScheduleCampaignPayload {
  campaignId: string;
  accountId: string;
  scheduledAt: string;
}
