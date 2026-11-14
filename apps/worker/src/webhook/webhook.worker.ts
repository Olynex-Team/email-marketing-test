import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost, InjectQueue } from "@nestjs/bullmq";
import { Job, Queue } from "bullmq";
import { prisma, TrackingEventType, resolveTenantId } from "@repo/database";
import { DatabaseSuppressionEngine } from "@repo/email";
import {
  WEBHOOK_QUEUE_NAME,
  WEBHOOK_DLQ_NAME,
  WebhookJobActions,
  ProcessWebhookEventsPayload,
  DeadLetterWebhookPayload,
} from "@repo/queue";

import { OutboundWebhookDispatcherService } from "../outbound-webhook/outbound-webhook.dispatcher";

@Processor(WEBHOOK_QUEUE_NAME)
@Injectable()
export class WebhookWorker extends WorkerHost {
  private readonly logger = new Logger(WebhookWorker.name);
  private readonly suppressionEngine = new DatabaseSuppressionEngine(prisma as any);

  constructor(
    @InjectQueue(WEBHOOK_DLQ_NAME) private readonly dlqQueue: Queue,
    private readonly webhookDispatcher: OutboundWebhookDispatcherService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing webhook job ${job.id} of type: ${job.name}`);

    if (job.name === WebhookJobActions.PROCESS_EVENTS) {
      return this.handleProcessEvents(job.data as ProcessWebhookEventsPayload);
    }

    this.logger.warn(`Unknown job name: ${job.name} in webhook queue`);
    return { status: "ignored" };
  }

  private async handleProcessEvents(payload: ProcessWebhookEventsPayload) {
    const { provider, events } = payload;
    this.logger.log(
      `Processing ${events?.length || 0} webhook events for provider: ${provider}`,
    );

    if (!events || events.length === 0) {
      return { count: 0 };
    }

    let processedCount = 0;
    let duplicateCount = 0;
    let dlqCount = 0;

    for (const rawEvent of events) {
      try {
        let legacyId = rawEvent.accountId || payload.accountId;
        let accountId: string | null = null;

        // 0. Tenant Normalization
        if (legacyId) {
          try {
            accountId = await resolveTenantId(prisma, legacyId);
            if (accountId !== legacyId) {
              this.logger.warn({
                msg: "Legacy tenant resolved in WebhookWorker",
                legacyId,
                canonicalWorkspaceId: accountId,
              });
            }
          } catch (err: any) {
            this.logger.error(`WebhookWorker tenant resolution failed for legacyId ${legacyId}: ${err.message}`);
            // Let accountId remain null to force DLQ routing
          }
        }
        let campaignId: string | null = null;
        let campaignRecipientId: string | null = null;
        let contactId: string | null = null;
        let senderIdentityId: string | null = null;
        let providerId: string | null = null;

        let isTransactional = false;
        let transactionalEmailId: string | null = null;

        // 1. Primary Resolution: Look up by providerMessageId
        if (rawEvent.providerMessageId) {
          // First, check if it's a TransactionalEmail
          const txEmail = await prisma.transactionalEmail.findFirst({
            where: { providerMessageId: rawEvent.providerMessageId },
            select: {
              id: true,
              accountId: true,
              senderIdentityId: true,
              providerId: true,
            },
          });

          if (txEmail) {
            accountId = txEmail.accountId;
            senderIdentityId = txEmail.senderIdentityId;
            providerId = txEmail.providerId;
            isTransactional = true;
            transactionalEmailId = txEmail.id;
          } else {
            // Fallback to TrackingEvent for campaigns
            const priorEvent = await prisma.trackingEvent.findFirst({
              where: { providerMessageId: rawEvent.providerMessageId },
              select: {
                accountId: true,
                campaignId: true,
                campaignRecipientId: true,
                contactId: true,
                senderIdentityId: true,
                providerId: true,
              },
            });

            if (priorEvent) {
              accountId = priorEvent.accountId;
              campaignId = priorEvent.campaignId;
              campaignRecipientId = priorEvent.campaignRecipientId;
              contactId = priorEvent.contactId;
              senderIdentityId = priorEvent.senderIdentityId;
              providerId = priorEvent.providerId;
            }
          }
        }

        // 2. Secondary Resolution: Recipient Email Fallback (Only for campaigns if contact not found)
        if (!isTransactional && !contactId && rawEvent.recipientEmail) {
          const contact = await prisma.contact.findFirst({
            where: {
              email: rawEvent.recipientEmail,
              ...(accountId ? { accountId } : {}),
            },
            select: { id: true, accountId: true },
          });

          if (contact) {
            contactId = contact.id;
            if (!accountId) {
              accountId = contact.accountId;
            }
          }
        }

        // If no tenant account or contact could be resolved (and it's not a transactional email), route to DLQ
        if (!accountId || (!isTransactional && !contactId)) {
          this.logger.warn(
            `Unable to resolve account or contact for webhook event: ${rawEvent.providerMessageId || rawEvent.recipientEmail}. Routing to DLQ.`,
          );
          await this.dlqQueue.add(WebhookJobActions.DEAD_LETTER_EVENT, {
            provider: rawEvent.provider,
            accountId: rawEvent.accountId,
            event: rawEvent,
            error: "Failed to resolve tenant account or contact",
            failedAt: new Date().toISOString(),
          } as DeadLetterWebhookPayload);
          dlqCount++;
          continue;
        }

        // 3. Database Idempotency Check
        const existing = await prisma.trackingEvent.findFirst({
          where: {
            accountId,
            type: rawEvent.type as TrackingEventType,
            ...(rawEvent.providerMessageId
              ? { providerMessageId: rawEvent.providerMessageId }
              : {}),
            contactId,
            ...(campaignId ? { campaignId } : {}),
          },
          select: { id: true },
        });

        if (existing) {
          duplicateCount++;
          continue;
        }

        // 4. Create immutable TrackingEvent record
        const trackingEvent = await prisma.trackingEvent.create({
          data: {
            accountId,
            campaignId,
            campaignRecipientId,
            contactId,
            senderIdentityId,
            providerId,
            type: rawEvent.type as TrackingEventType,
            source: "WEBHOOK",
            providerMessageId: rawEvent.providerMessageId || null,
            metadata: rawEvent.metadata ? (rawEvent.metadata as any) : undefined,
            occurredAt: rawEvent.occurredAt
              ? new Date(rawEvent.occurredAt)
              : new Date(),
          },
        });

        // 4.5. Sync Contact, CampaignRecipient, LastEngaged & Auto-Suppression
        const recipientStatusMap: Partial<Record<string, string>> = {
          DELIVERED: "DELIVERED",
          BOUNCED: "BOUNCED",
          HARD_BOUNCE: "BOUNCED",
          SOFT_BOUNCE: "SOFT_BOUNCED",
          COMPLAINED: "COMPLAINED",
          SPAM: "COMPLAINED",
          UNSUBSCRIBED: "UNSUBSCRIBED",
          FAILED: "FAILED",
          DROPPED: "FAILED",
        };
        const nextRecipientStatus = recipientStatusMap[rawEvent.type];
        if (campaignRecipientId && nextRecipientStatus) {
          await prisma.campaignRecipient.updateMany({
            where: { id: campaignRecipientId, accountId },
            data: { deliveryStatus: nextRecipientStatus as any },
          });
        }

        if (
          contactId &&
          ["OPENED", "CLICKED", "REPLIED"].includes(rawEvent.type)
        ) {
          await prisma.contact.updateMany({
            where: { id: contactId, accountId },
            data: {
              lastEngagedAt: rawEvent.occurredAt
                ? new Date(rawEvent.occurredAt)
                : new Date(),
            },
          });
        }

        let suppressionReason:
          | "HARD_BOUNCE"
          | "COMPLAINT"
          | "UNSUBSCRIBED"
          | null = null;
        let nextContactStatus:
          | "BOUNCED"
          | "COMPLAINED"
          | "UNSUBSCRIBED"
          | null = null;

        if (["BOUNCED", "HARD_BOUNCE"].includes(rawEvent.type)) {
          suppressionReason = "HARD_BOUNCE";
          nextContactStatus = "BOUNCED";
        } else if (["COMPLAINED", "SPAM"].includes(rawEvent.type)) {
          suppressionReason = "COMPLAINT";
          nextContactStatus = "COMPLAINED";
        } else if (rawEvent.type === "UNSUBSCRIBED") {
          suppressionReason = "UNSUBSCRIBED";
          nextContactStatus = "UNSUBSCRIBED";
        } else if (rawEvent.type === "SOFT_BOUNCE" && contactId) {
          const thirtyDaysAgo = new Date(
            Date.now() - 30 * 24 * 60 * 60 * 1000,
          );
          const recentSoftBounces = await prisma.trackingEvent.count({
            where: {
              accountId,
              contactId,
              type: TrackingEventType.SOFT_BOUNCE,
              occurredAt: { gte: thirtyDaysAgo },
            },
          });
          if (recentSoftBounces >= 3) {
            suppressionReason = "HARD_BOUNCE";
            nextContactStatus = "BOUNCED";
          }
        }

        if (contactId && nextContactStatus) {
          await prisma.contact.updateMany({
            where: { id: contactId, accountId },
            data: { status: nextContactStatus },
          });
        }

        if (suppressionReason) {
          let suppressionEmail = rawEvent.recipientEmail;

          if (contactId) {
            const contact = await prisma.contact.findUnique({
              where: { id: contactId, accountId },
              select: { email: true },
            });
            if (contact) {
              suppressionEmail = contact.email;
            }
          }

          if (suppressionEmail) {
            await this.suppressionEngine.addSuppression(
              accountId,
              suppressionEmail.toLowerCase().trim(),
              suppressionReason,
              "WEBHOOK",
              contactId || undefined,
            );
            this.logger.log(
              `Created permanent suppression for ${suppressionEmail} in account ${accountId} due to ${suppressionReason}`,
            );
          }
        }

        // 5. Dispatch Outbound Webhook for Transactional Emails
        if (isTransactional && transactionalEmailId) {
          const typeMap: Record<string, string> = {
            [TrackingEventType.DELIVERED]: "transactional.email.delivered",
            [TrackingEventType.BOUNCED]: "transactional.email.bounced",
            [TrackingEventType.HARD_BOUNCE]: "transactional.email.bounced",
            [TrackingEventType.COMPLAINED]: "transactional.email.complained",
            [TrackingEventType.SPAM]: "transactional.email.complained",
          };

          const eventType = typeMap[rawEvent.type];
          if (eventType) {
            await this.webhookDispatcher.dispatch(
              accountId,
              eventType,
              transactionalEmailId, // Use TransactionalEmail.id as eventId
              {
                id: transactionalEmailId,
                type: eventType,
                providerMessageId: rawEvent.providerMessageId,
                recipientEmail: rawEvent.recipientEmail,
                occurredAt: trackingEvent.occurredAt.toISOString(),
                metadata: rawEvent.metadata,
              },
            );
          }
        }

        processedCount++;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Unknown error";
        this.logger.error(`Failed to process webhook event: ${errorMsg}`, err);
        await this.dlqQueue.add(WebhookJobActions.DEAD_LETTER_EVENT, {
          provider: rawEvent.provider,
          accountId: rawEvent.accountId,
          event: rawEvent,
          error: errorMsg,
          failedAt: new Date().toISOString(),
        } as DeadLetterWebhookPayload);
        dlqCount++;
      }
    }

    this.logger.log(
      `Webhook batch summary: ${processedCount} processed, ${duplicateCount} duplicate, ${dlqCount} dead-lettered.`,
    );

    return { processedCount, duplicateCount, dlqCount };
  }
}
