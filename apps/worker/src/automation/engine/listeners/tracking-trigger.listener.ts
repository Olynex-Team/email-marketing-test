import { Injectable, Logger } from "@nestjs/common";

export interface TrackingTriggerEvent {
  accountId: string;
  contactId: string;
  campaignId?: string;
  type: string; // e.g. "EMAIL_OPENED", "LINK_CLICKED", "DELIVERED", "LANDING_PAGE_SUBMITTED", "FORM_SUBMITTED"
  metadata?: Record<string, any>;
  occurredAt?: string | Date;
}

@Injectable()
export class TrackingTriggerListener {
  private readonly logger = new Logger(TrackingTriggerListener.name);

  /**
   * Evaluates whether an active workflow's trigger node matches the tracking event
   */
  matches(
    triggerNodeConfig: Record<string, any>,
    triggerSubType: string,
    event: TrackingTriggerEvent,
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

    if (
      triggerNodeConfig.formId &&
      triggerNodeConfig.formId !== event.metadata?.formId
    ) {
      return false;
    }

    if (
      triggerNodeConfig.landingPageId &&
      triggerNodeConfig.landingPageId !== event.metadata?.landingPageId
    ) {
      return false;
    }

    return true;
  }
}
