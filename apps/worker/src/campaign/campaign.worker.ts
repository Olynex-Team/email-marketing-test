import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  CAMPAIGN_QUEUE_NAME,
  CAMPAIGN_EMAIL_QUEUE_NAME,
  CampaignJobActions,
  EmailJobActions,
  type InitiateCampaignSendPayload,
  type ScheduleCampaignPayload,
  type RetryCampaignPayload,
  type ResumeCampaignPayload,
  type SendCampaignEmailPayload,
} from "@repo/queue";
import { prisma, Prisma } from "@repo/database";
import { DatabaseSuppressionEngine } from "@repo/email";
import { Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

@Processor(CAMPAIGN_QUEUE_NAME)
export class CampaignWorker extends WorkerHost {
  private readonly logger = new Logger(CampaignWorker.name);
  private readonly suppressionEngine = new DatabaseSuppressionEngine(prisma as any);

  constructor(
    @InjectQueue(CAMPAIGN_EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Received job ${job.id} of type ${job.name}`);

    switch (job.name) {
      case CampaignJobActions.INITIATE_SEND as string:
        await this.handleInitiateSend(job.data as InitiateCampaignSendPayload);
        break;
      case CampaignJobActions.SCHEDULE_SEND as string:
        await this.handleScheduleSend(job.data as ScheduleCampaignPayload);
        break;
      case CampaignJobActions.RETRY_FAILED as string:
        await this.handleRetryFailed(job.data as RetryCampaignPayload);
        break;
      case CampaignJobActions.RESUME_SEND as string:
        await this.handleResumeSend(job.data as ResumeCampaignPayload);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }

    return { status: "success" };
  }

  private async dispatchRecipientsInBatches(
    campaignId: string,
    accountId: string,
    recipientWhereClause: Prisma.CampaignRecipientWhereInput
  ) {
    const BATCH_SIZE = parseInt(process.env.CAMPAIGN_EMAIL_DISPATCH_BATCH_SIZE || "5000", 10);
    let totalValid = 0;
    let totalSuppressed = 0;
    const now = new Date();
    let hasMore = true;
    let cursor: string | undefined = undefined;

    while (hasMore) {
      const pendingRecipients: Array<{ id: string; contact: { email: string } }> = await prisma.campaignRecipient.findMany({
        where: recipientWhereClause,
        take: BATCH_SIZE,
        skip: cursor ? 1 : 0,
        ...(cursor ? { cursor: { id: cursor } } : {}),
        orderBy: { id: "asc" },
        select: { id: true, contact: { select: { email: true } } },
      });

      if (pendingRecipients.length === 0) {
        hasMore = false;
        break;
      }

      cursor = pendingRecipients[pendingRecipients.length - 1]?.id;

      const allEmails = pendingRecipients.map((r: any) => r.contact.email);
      const suppressedEmails = await this.suppressionEngine.getSuppressedEmails(
        accountId,
        allEmails
      );

      const validRecipientIds: string[] = [];
      const suppressedRecipientIds: string[] = [];

      for (const r of pendingRecipients as any[]) {
        const normalizedEmail = r.contact.email.toLowerCase().trim();
        if (suppressedEmails.has(normalizedEmail)) {
          suppressedRecipientIds.push(r.id);
        } else {
          validRecipientIds.push(r.id);
        }
      }

      totalSuppressed += suppressedRecipientIds.length;
      totalValid += validRecipientIds.length;

      // Mark suppressed recipients as SUPPRESSED
      if (suppressedRecipientIds.length > 0) {
        await prisma.campaignRecipient.updateMany({
          where: { id: { in: suppressedRecipientIds } },
          data: {
            deliveryStatus: "SUPPRESSED",
            failureReason: "Suppressed before sending",
            failedAt: now,
          },
        });
        this.logger.log(
          `Filtered out ${suppressedRecipientIds.length} suppressed recipients for campaign ${campaignId}`
        );
      }

      if (validRecipientIds.length > 0) {
        const executableIds: string[] = [];

        // Determine which jobs can be safely added/replaced
        for (const id of validRecipientIds) {
          const job = await this.emailQueue.getJob(id);
          
          if (job) {
            const state = await job.getState();
            if (state === "failed") {
              // Remove terminal failed job to allow re-enqueue
              await job.remove();
              executableIds.push(id);
            } else if (state === "completed") {
              // Completed jobs shouldn't be blindly resent
              this.logger.warn(`Recipient ${id} has COMPLETED job in BullMQ but is PENDING in DB. Skipping duplicate.`);
            } else {
              // active, waiting, delayed
              this.logger.warn(`Recipient ${id} has existing ${state} job. Preserving existing job.`);
            }
          } else {
            executableIds.push(id);
          }
        }

        if (executableIds.length > 0) {
          await prisma.campaignRecipient.updateMany({
            where: { id: { in: executableIds } },
            data: {
              deliveryStatus: "QUEUED",
              queuedAt: now,
            },
          });

          const jobs = executableIds.map((id) => {
            const payload: SendCampaignEmailPayload = {
              campaignId,
              accountId,
              campaignRecipientId: id,
            };
            return {
              name: EmailJobActions.SEND_CAMPAIGN_EMAIL,
              data: payload,
              opts: {
                jobId: id, // deterministic Job ID prevents duplicate dispatch
                attempts: 3,
                backoff: { type: "exponential", delay: 5000 },
              },
            };
          });

          this.logger.log(
            `Dispatching ${jobs.length} individual campaign email jobs to queue for campaign ${campaignId}`
          );
          await this.emailQueue.addBulk(jobs);
        }
      }
    }

    return { totalValid, totalSuppressed };
  }

  private async handleInitiateSend(payload: InitiateCampaignSendPayload) {
    const { campaignId, accountId } = payload;
    this.logger.log(`Initiating send for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign) {
      this.logger.error(`Campaign ${campaignId} not found`);
      return;
    }

    if (campaign.status === "CANCELLED" || campaign.status === "PAUSED") {
      this.logger.warn(`Campaign ${campaignId} is ${campaign.status}. Aborting send.`);
      return;
    }

    await prisma.campaign.update({
      where: { id: campaignId },
      data: { 
        status: "SENDING",
        sentAt: campaign.sentAt ?? new Date()
      },
    });

    const { totalValid, totalSuppressed } = await this.dispatchRecipientsInBatches(
      campaignId,
      accountId,
      { campaignId, accountId, deliveryStatus: "PENDING" }
    );

    if (totalValid === 0) {
      this.logger.log(
        `No valid recipients for campaign ${campaignId}. Marking completed.`
      );
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "COMPLETED", sentAt: new Date() },
      });
      await prisma.campaignEvent.create({
        data: {
          accountId,
          campaignId,
          type: "COMPLETED",
          actorType: "WORKER",
          metadata: { totalRecipients: 0, suppressedRecipients: totalSuppressed },
        },
      });
      return;
    }

    // Record STARTED event by Worker
    await prisma.campaignEvent.create({
      data: {
        accountId,
        campaignId,
        type: "STARTED",
        actorType: "WORKER",
        metadata: {
          totalRecipients: totalValid,
          suppressedRecipients: totalSuppressed,
        },
      },
    });
  }

  private async handleRetryFailed(payload: RetryCampaignPayload) {
    const { campaignId, accountId, recipientIds, maxRetries = 3 } = payload;
    this.logger.log(`Retrying failed recipients for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign || campaign.status === "CANCELLED" || campaign.status === "PAUSED") {
      this.logger.warn(
        `Campaign ${campaignId} is missing or ${campaign?.status}. Aborting retry.`
      );
      return;
    }

    // First transition eligible recipients back to PENDING and increment retry count
    await prisma.campaignRecipient.updateMany({
      where: {
        campaignId,
        accountId,
        deliveryStatus: "FAILED",
        retryCount: { lt: maxRetries },
        ...(recipientIds?.length ? { id: { in: recipientIds } } : {}),
      },
      data: {
        deliveryStatus: "PENDING",
        failureReason: null,
        failedAt: null,
        retryCount: { increment: 1 },
      },
    });

    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENDING" },
    });

    const { totalValid } = await this.dispatchRecipientsInBatches(
      campaignId,
      accountId,
      { 
        campaignId, 
        accountId, 
        deliveryStatus: "PENDING",
        ...(recipientIds?.length ? { id: { in: recipientIds } } : {}),
      }
    );

    if (totalValid === 0) {
      this.logger.log(`No eligible failed recipients for retry on campaign ${campaignId}.`);
    }
  }

  private async handleResumeSend(payload: ResumeCampaignPayload) {
    const { campaignId, accountId } = payload;
    this.logger.log(`Resuming sending for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign || campaign.status !== "SENDING") {
      this.logger.warn(
        `Campaign ${campaignId} status is not SENDING (current: ${campaign?.status}). Aborting resume.`
      );
      return;
    }

    await this.dispatchRecipientsInBatches(campaignId, accountId, {
      campaignId,
      accountId,
      deliveryStatus: "PENDING",
    });
  }

  private async handleScheduleSend(payload: ScheduleCampaignPayload) {
    const { campaignId, accountId } = payload;
    this.logger.log(`Executing scheduled send for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign) {
      this.logger.error(`Campaign ${campaignId} not found`);
      return;
    }

    if (campaign.status === "CANCELLED" || campaign.status !== "SCHEDULED") {
      this.logger.warn(
        `Scheduled campaign ${campaignId} is ${campaign.status}. Aborting.`
      );
      return;
    }

    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "QUEUED" },
    });

    await this.handleInitiateSend({ campaignId, accountId });
  }
}
