import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost, InjectQueue } from "@nestjs/bullmq";
import { Job, Queue } from "bullmq";
import {
  prisma,
  TrackingEventType,
  SuppressionReason,
  SuppressionSource,
} from "@repo/database";
import {
  TRACKING_QUEUE_NAME,
  TRACKING_DLQ_NAME,
  TrackingJobActions,
  ProcessTrackingEventsPayload,
  DeadLetterTrackingPayload,
} from "@repo/queue";
import { TriggerResolver } from "../automation/engine/trigger-resolver";

@Processor(TRACKING_QUEUE_NAME)
@Injectable()
export class TrackingWorker extends WorkerHost {
  private readonly logger = new Logger(TrackingWorker.name);

  constructor(
    @InjectQueue(TRACKING_DLQ_NAME) private readonly dlqQueue: Queue,
    private readonly triggerResolver: TriggerResolver,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing tracking job ${job.id} of type: ${job.name}`);

    if (job.name === TrackingJobActions.PROCESS_EVENTS) {
      return this.handleProcessEvents(job.data as ProcessTrackingEventsPayload);
    }

    this.logger.warn(`Unknown job name: ${job.name} in tracking queue`);
    return { status: "ignored" };
  }

  private async handleProcessEvents(payload: ProcessTrackingEventsPayload) {
    const { events } = payload;

    if (!events || events.length === 0) {
      return { count: 0 };
    }

    let processedCount = 0;
    let dlqCount = 0;

    for (const rawEvent of events) {
      try {
        let accountId = payload.accountId;
        let {
          contactId,
          campaignId,
          campaignRecipientId,
          senderIdentityId,
          providerId,
        } = rawEvent;

        // If the event is from a fast API route, it might only have the token ID.
        // We should resolve the full token payload from the DB.
        if (rawEvent.token && (!contactId || accountId === "unknown-yet")) {
          const tokenRecord = await (prisma as any).trackingToken.findUnique({
            where: { token: rawEvent.token },
          });

          if (!tokenRecord) {
            throw new Error(`Token ${rawEvent.token} not found in database.`);
          }

          accountId = tokenRecord.accountId;
          contactId = tokenRecord.contactId;
          campaignId = tokenRecord.campaignId || undefined;
          campaignRecipientId = tokenRecord.campaignRecipientId || undefined;
          senderIdentityId = tokenRecord.senderIdentityId || undefined;
          providerId = tokenRecord.providerId || undefined;
        }

        // Create immutable TrackingEvent record (contactId can be null for anonymous events)
        await prisma.trackingEvent.create({
          data: {
            accountId: accountId!,
            campaignId: campaignId || null,
            campaignRecipientId: campaignRecipientId || null,
            contactId: contactId || null,
            senderIdentityId: senderIdentityId || null,
            providerId: providerId || null,
            type: rawEvent.type as TrackingEventType,
            source: (rawEvent.source as any) || "SYSTEM",
            metadata: rawEvent.metadata
              ? (rawEvent.metadata as any)
              : undefined,
            occurredAt: rawEvent.occurredAt
              ? new Date(rawEvent.occurredAt)
              : new Date(),
          },
        });

        // If contactId is present, evaluate engagement, status, suppression & automation triggers
        if (contactId && accountId) {
          if (["OPENED", "CLICKED", "REPLIED"].includes(rawEvent.type)) {
            await prisma.contact.updateMany({
              where: { id: contactId, accountId },
              data: {
                lastEngagedAt: rawEvent.occurredAt
                  ? new Date(rawEvent.occurredAt)
                  : new Date(),
              },
            });
          }

          let suppressionReason: SuppressionReason | null = null;
          let contactStatus: "BOUNCED" | "COMPLAINED" | "UNSUBSCRIBED" | null =
            null;

          if (["BOUNCED", "HARD_BOUNCE"].includes(rawEvent.type)) {
            suppressionReason = SuppressionReason.HARD_BOUNCE;
            contactStatus = "BOUNCED";
          } else if (["COMPLAINED", "SPAM"].includes(rawEvent.type)) {
            suppressionReason = SuppressionReason.COMPLAINT;
            contactStatus = "COMPLAINED";
          } else if (rawEvent.type === "UNSUBSCRIBED") {
            suppressionReason = SuppressionReason.UNSUBSCRIBED;
            contactStatus = "UNSUBSCRIBED";
          } else if (rawEvent.type === "SOFT_BOUNCE") {
            const thirtyDaysAgo = new Date(
              Date.now() - 30 * 24 * 60 * 60 * 1000,
            );
            const recentSoftBounces = await prisma.trackingEvent.count({
              where: {
                accountId,
                contactId,
                type: "SOFT_BOUNCE",
                occurredAt: { gte: thirtyDaysAgo },
              },
            });
            if (recentSoftBounces >= 3) {
              suppressionReason = SuppressionReason.HARD_BOUNCE;
              contactStatus = "BOUNCED";
            }
          }

          if (contactStatus) {
            await prisma.contact.updateMany({
              where: { id: contactId, accountId },
              data: { status: contactStatus },
            });
          }

          if (suppressionReason) {
            const email = await this.resolveContactEmail(contactId);
            if (email) {
              await this.upsertSuppression(
                accountId,
                email,
                contactId,
                suppressionReason,
              );
            }
          }

          // Automation Trigger Evaluation
          try {
            await this.triggerResolver.handleTrackingEvent({
              accountId,
              contactId,
              campaignId,
              type: rawEvent.type,
              metadata: rawEvent.metadata,
              occurredAt: rawEvent.occurredAt,
            });
          } catch (triggerErr) {
            this.logger.error(
              `Failed to evaluate automation triggers: ${triggerErr}`,
            );
          }
        }

        processedCount++;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Unknown error";
        this.logger.error(`Failed to process tracking event: ${errorMsg}`, err);
        await this.dlqQueue.add(TrackingJobActions.DEAD_LETTER_EVENT, {
          accountId:
            payload.accountId !== "unknown-yet" ? payload.accountId : undefined,
          event: rawEvent,
          error: errorMsg,
          failedAt: new Date().toISOString(),
        } as DeadLetterTrackingPayload);
        dlqCount++;
      }
    }

    return { processed: processedCount, dlq: dlqCount };
  }

  private async resolveContactEmail(contactId: string): Promise<string | null> {
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      select: { email: true },
    });
    return contact?.email || null;
  }

  private async upsertSuppression(
    accountId: string,
    email: string,
    contactId: string,
    reason: SuppressionReason,
  ) {
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.suppressionRecord.findFirst({
      where: { accountId, email: normalizedEmail, active: true },
    });

    if (!existing) {
      await prisma.suppressionRecord.create({
        data: {
          accountId,
          email: normalizedEmail,
          contactId,
          reason,
          source: SuppressionSource.WORKER,
          active: true,
        },
      });
      this.logger.log(`Automatically suppressed ${email} due to ${reason}`);
    }
  }
}
