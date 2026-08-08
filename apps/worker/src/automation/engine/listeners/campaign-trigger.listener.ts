import { Injectable, Logger } from '@nestjs/common';

export interface CampaignTriggerEvent {
  accountId: string;
  contactId: string;
  campaignId: string;
  type: 'CAMPAIGN_COMPLETED' | 'CAMPAIGN_SENT';
  metadata?: Record<string, any>;
}

@Injectable()
export class CampaignTriggerListener {
  private readonly logger = new Logger(CampaignTriggerListener.name);

  /**
   * Evaluates whether an active workflow's trigger node matches the campaign event
   */
  matches(
    triggerNodeConfig: Record<string, any>,
    triggerSubType: string,
    event: CampaignTriggerEvent,
  ): boolean {
    if (triggerSubType !== event.type) {
      return false;
    }

    if (
      triggerNodeConfig.campaignId &&
      triggerNodeConfig.campaignId !== event.campaignId
    ) {
      return false;
    }

    return true;
  }
}
