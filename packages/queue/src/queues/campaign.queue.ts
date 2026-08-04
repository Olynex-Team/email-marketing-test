export const CAMPAIGN_QUEUE_NAME = 'campaign';

export enum CampaignJobActions {
  /** Orchestrates the full send: transitions status, creates chunk jobs */
  INITIATE_SEND = 'campaign-initiate-send',
  /** Fires at the scheduled time to kick off the send */
  SCHEDULE_SEND = 'campaign-schedule-send',
  /** Retries failed recipients under the retry cap */
  RETRY_FAILED = 'campaign-retry-failed',
  /** Resumes sending for a paused campaign */
  RESUME_SEND = 'campaign-resume-send',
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

/** Payload for retrying failed recipients */
export interface RetryCampaignPayload {
  campaignId: string;
  accountId: string;
  recipientIds?: string[];
  maxRetries?: number;
}

/** Payload for resuming a paused campaign */
export interface ResumeCampaignPayload {
  campaignId: string;
  accountId: string;
}

