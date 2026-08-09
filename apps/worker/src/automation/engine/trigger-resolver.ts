import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { prisma } from '@repo/database';
import {
  AUTOMATION_QUEUE_NAME,
  AutomationJobActions,
  type EnrollContactJobPayload,
} from '@repo/queue';
import {
  ContactTriggerListener,
  type ContactTriggerEvent,
} from './listeners/contact-trigger.listener';
import {
  CampaignTriggerListener,
  type CampaignTriggerEvent,
} from './listeners/campaign-trigger.listener';
import {
  TrackingTriggerListener,
  type TrackingTriggerEvent,
} from './listeners/tracking-trigger.listener';
import {
  ManualTriggerListener,
  type ManualTriggerEvent,
} from './listeners/manual-trigger.listener';

@Injectable()
export class TriggerResolver {
  private readonly logger = new Logger(TriggerResolver.name);

  constructor(
    @InjectQueue(AUTOMATION_QUEUE_NAME) private readonly automationQueue: Queue,
    private readonly contactListener: ContactTriggerListener,
    private readonly campaignListener: CampaignTriggerListener,
    private readonly trackingListener: TrackingTriggerListener,
    private readonly manualListener: ManualTriggerListener,
  ) {}

  /**
   * Handle incoming Contact domain events (CONTACT_ADDED, TAG_ADDED, LIST_JOINED, etc.)
   */
  async handleContactEvent(event: ContactTriggerEvent): Promise<number> {
    const workflows = await this.findActiveWorkflowsWithTriggers(
      event.accountId,
    );
    let enrolledCount = 0;

    for (const wf of workflows) {
      const activeVersion = wf.versions[0];
      if (!activeVersion) continue;

      const triggerNode = activeVersion.nodes.find((n) => n.type === 'TRIGGER');
      if (!triggerNode) continue;

      const config = (triggerNode.config as Record<string, any>) || {};
      if (this.contactListener.matches(config, triggerNode.subType, event)) {
        const idempotencyKey = `evt_${wf.id}_${activeVersion.id}_${event.contactId}_${event.type}_${event.tagId || event.listId || ''}`;
        await this.enroll(
          wf.id,
          activeVersion.id,
          event.accountId,
          event.contactId,
          event,
          idempotencyKey,
        );
        enrolledCount++;
      }
    }

    return enrolledCount;
  }

  /**
   * Handle incoming Campaign domain events (CAMPAIGN_COMPLETED)
   */
  async handleCampaignEvent(event: CampaignTriggerEvent): Promise<number> {
    const workflows = await this.findActiveWorkflowsWithTriggers(
      event.accountId,
    );
    let enrolledCount = 0;

    for (const wf of workflows) {
      const activeVersion = wf.versions[0];
      if (!activeVersion) continue;

      const triggerNode = activeVersion.nodes.find((n) => n.type === 'TRIGGER');
      if (!triggerNode) continue;

      const config = (triggerNode.config as Record<string, any>) || {};
      if (this.campaignListener.matches(config, triggerNode.subType, event)) {
        const idempotencyKey = `evt_${wf.id}_${activeVersion.id}_${event.contactId}_${event.type}_${event.campaignId}`;
        await this.enroll(
          wf.id,
          activeVersion.id,
          event.accountId,
          event.contactId,
          event,
          idempotencyKey,
        );
        enrolledCount++;
      }
    }

    return enrolledCount;
  }

  /**
   * Handle incoming Tracking events (LANDING_PAGE_SUBMITTED, FORM_SUBMITTED, OPENED, CLICKED, etc.)
   */
  async handleTrackingEvent(event: TrackingTriggerEvent): Promise<number> {
    const workflows = await this.findActiveWorkflowsWithTriggers(
      event.accountId,
    );
    let enrolledCount = 0;

    for (const wf of workflows) {
      const activeVersion = wf.versions[0];
      if (!activeVersion) continue;

      const triggerNode = activeVersion.nodes.find((n) => n.type === 'TRIGGER');
      if (!triggerNode) continue;

      const config = (triggerNode.config as Record<string, any>) || {};
      if (this.trackingListener.matches(config, triggerNode.subType, event)) {
        const idempotencyKey =
          event.metadata?.eventId
            ? `evt_${wf.id}_${activeVersion.id}_${event.contactId}_${event.metadata.eventId}`
            : `evt_${wf.id}_${activeVersion.id}_${event.contactId}_${event.type}_${event.metadata?.landingPageId || event.metadata?.formId || ''}_${event.occurredAt || ''}`;

        await this.enroll(
          wf.id,
          activeVersion.id,
          event.accountId,
          event.contactId,
          event,
          idempotencyKey,
        );
        enrolledCount++;
      }
    }

    return enrolledCount;
  }

  /**
   * Handle Manual trigger enrollment
   */
  async handleManualEnrollment(event: ManualTriggerEvent): Promise<boolean> {
    const workflow = await prisma.workflow.findFirst({
      where: {
        id: event.workflowId,
        accountId: event.accountId,
        deletedAt: null,
      },
      include: {
        versions: {
          where: { status: 'ACTIVE' },
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!workflow || workflow.status !== 'ACTIVE' || !workflow.versions[0]) {
      this.logger.warn(
        `Manual enrollment failed: workflow ${event.workflowId} not active`,
      );
      return false;
    }

    const idempotencyKey = this.manualListener.generateIdempotencyKey(
      event.workflowId,
      event.contactId,
      Date.now(),
    );

    await this.enroll(
      workflow.id,
      workflow.versions[0].id,
      event.accountId,
      event.contactId,
      event.metadata || { type: 'MANUAL' },
      idempotencyKey,
    );

    return true;
  }

  private async findActiveWorkflowsWithTriggers(accountId: string) {
    return prisma.workflow.findMany({
      where: {
        accountId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      include: {
        versions: {
          where: { status: 'ACTIVE' },
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            nodes: {
              where: { type: 'TRIGGER' },
            },
          },
        },
      },
    });
  }

  private async enroll(
    workflowId: string,
    workflowVersionId: string,
    accountId: string,
    contactId: string,
    triggerEvent: Record<string, any>,
    idempotencyKey: string,
  ) {
    await this.automationQueue.add(
      AutomationJobActions.ENROLL_CONTACT,
      {
        workflowId,
        workflowVersionId,
        accountId,
        contactId,
        triggerEvent,
        idempotencyKey,
      } as EnrollContactJobPayload,
      {
        removeOnComplete: true,
      },
    );
  }
}
