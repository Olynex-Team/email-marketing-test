import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  CAMPAIGN_QUEUE_NAME,
  EMAIL_QUEUE_NAME,
  CampaignJobActions,
  EmailJobActions,
  type InitiateCampaignSendPayload,
  type ScheduleCampaignPayload,
  type RetryCampaignPayload,
  type ResumeCampaignPayload,
  type SendCampaignChunkPayload,
} from "@repo/queue";
import { prisma } from "@repo/database";
import { DatabaseSuppressionEngine } from "@repo/email";
import { Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

@Processor(CAMPAIGN_QUEUE_NAME)
export class CampaignWorker extends WorkerHost {
  private readonly logger = new Logger(CampaignWorker.name);
  private readonly suppressionEngine = new DatabaseSuppressionEngine(prisma as any);

  constructor(
    @InjectQueue(EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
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

    if (campaign.status === "CANCELLED") {
      this.logger.warn(`Campaign ${campaignId} was cancelled. Aborting send.`);
      return;
    }

    if (campaign.status === "PAUSED") {
      this.logger.warn(
        `Campaign ${campaignId} is paused. Aborting new chunk dispatch.`,
      );
      return;
    }

    // Transition to SENDING
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENDING" },
    });

    // Fetch pending recipients to reserve and chunk them
    const pendingRecipients = await prisma.campaignRecipient.findMany({
      where: {
        campaignId,
        accountId,
        deliveryStatus: "PENDING",
      },
      select: { id: true, contact: { select: { email: true } } },
    });

    if (pendingRecipients.length === 0) {
      this.logger.log(
        `No pending recipients for campaign ${campaignId}. Marking completed.`,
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
          metadata: { totalRecipients: 0 },
        },
      });
      return;
    }

    const now = new Date();

    // Identify suppressed emails
    const allEmails = pendingRecipients.map((r) => r.contact.email);
    const suppressedEmails = await this.suppressionEngine.getSuppressedEmails(
      accountId,
      allEmails
    );

    const validRecipientIds: string[] = [];
    const suppressedRecipientIds: string[] = [];

    for (const r of pendingRecipients) {
      const normalizedEmail = r.contact.email.toLowerCase().trim();
      if (suppressedEmails.has(normalizedEmail)) {
        suppressedRecipientIds.push(r.id);
      } else {
        validRecipientIds.push(r.id);
      }
    }

    // Mark suppressed recipients as FAILED (Suppressed)
    if (suppressedRecipientIds.length > 0) {
      await prisma.campaignRecipient.updateMany({
        where: { id: { in: suppressedRecipientIds } },
        data: {
          deliveryStatus: "FAILED",
          failureReason: "Suppressed before sending",
          failedAt: now,
        },
      });
      this.logger.log(`Filtered out ${suppressedRecipientIds.length} suppressed recipients for campaign ${campaignId}`);
    }

    if (validRecipientIds.length === 0) {
      this.logger.log(`No valid (unsuppressed) recipients for campaign ${campaignId}. Marking completed.`);
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "COMPLETED", sentAt: now },
      });
      await prisma.campaignEvent.create({
        data: {
          accountId,
          campaignId,
          type: "COMPLETED",
          actorType: "WORKER",
          metadata: { totalRecipients: 0, suppressedRecipients: suppressedRecipientIds.length },
        },
      });
      return;
    }

    // Transition valid recipients: PENDING -> QUEUED and populate queuedAt timestamp
    await prisma.campaignRecipient.updateMany({
      where: {
        id: { in: validRecipientIds },
      },
      data: {
        deliveryStatus: "QUEUED",
        queuedAt: now,
      },
    });

    // Record STARTED event by Worker
    await prisma.campaignEvent.create({
      data: {
        accountId,
        campaignId,
        type: "STARTED",
        actorType: "WORKER",
        metadata: { totalRecipients: validRecipientIds.length, suppressedRecipients: suppressedRecipientIds.length },
      },
    });

    const chunkSize = 500;
    const chunkJobs = [];

    for (let i = 0; i < validRecipientIds.length; i += chunkSize) {
      const chunkRecipientIds = validRecipientIds.slice(i, i + chunkSize);
      const chunkIndex = Math.floor(i / chunkSize);

      const chunkPayload: SendCampaignChunkPayload = {
        campaignId,
        accountId,
        chunkIndex,
        chunkSize,
        recipientIds: chunkRecipientIds,
      };

      chunkJobs.push({
        name: EmailJobActions.SEND_CAMPAIGN_CHUNK,
        data: chunkPayload,
      });
    }

    this.logger.log(
      `Creating ${chunkJobs.length} chunk jobs with reserved recipients for campaign ${campaignId}`,
    );
    await this.emailQueue.addBulk(chunkJobs);
  }

  private async handleRetryFailed(payload: RetryCampaignPayload) {
    const { campaignId, accountId, recipientIds, maxRetries = 3 } = payload;
    this.logger.log(`Retrying failed recipients for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign) {
      this.logger.error(`Campaign ${campaignId} not found`);
      return;
    }

    if (campaign.status === "CANCELLED" || campaign.status === "PAUSED") {
      this.logger.warn(
        `Campaign ${campaignId} is ${campaign.status}. Aborting retry chunk creation.`,
      );
      return;
    }

    const failedRecipients = await prisma.campaignRecipient.findMany({
      where: {
        campaignId,
        accountId,
        deliveryStatus: "FAILED",
        retryCount: { lt: maxRetries },
        ...(recipientIds?.length ? { id: { in: recipientIds } } : {}),
      },
      select: { id: true },
    });

    if (failedRecipients.length === 0) {
      this.logger.log(
        `No eligible failed recipients for retry on campaign ${campaignId}.`,
      );
      return;
    }

    const retryIds = failedRecipients.map((r) => r.id);
    const now = new Date();

    // Transition recipients: FAILED -> QUEUED, clear failureReason & failedAt, increment retryCount
    await prisma.campaignRecipient.updateMany({
      where: {
        id: { in: retryIds },
      },
      data: {
        deliveryStatus: "QUEUED",
        queuedAt: now,
        failureReason: null,
        failedAt: null,
        retryCount: { increment: 1 },
      },
    });

    // Make sure campaign status is SENDING
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENDING" },
    });

    const chunkSize = 500;
    const chunkJobs = [];

    for (let i = 0; i < retryIds.length; i += chunkSize) {
      const chunkRecipientIds = retryIds.slice(i, i + chunkSize);
      const chunkIndex = Math.floor(i / chunkSize);

      const chunkPayload: SendCampaignChunkPayload = {
        campaignId,
        accountId,
        chunkIndex,
        chunkSize,
        recipientIds: chunkRecipientIds,
      };

      chunkJobs.push({
        name: EmailJobActions.SEND_CAMPAIGN_CHUNK,
        data: chunkPayload,
      });
    }

    this.logger.log(
      `Creating ${chunkJobs.length} chunk jobs for ${retryIds.length} retried recipients on campaign ${campaignId}`,
    );
    await this.emailQueue.addBulk(chunkJobs);
  }

  private async handleResumeSend(payload: ResumeCampaignPayload) {
    const { campaignId, accountId } = payload;
    this.logger.log(`Resuming sending for campaign ${campaignId}`);

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
    });

    if (!campaign || campaign.status !== "SENDING") {
      this.logger.warn(
        `Campaign ${campaignId} status is not SENDING (current: ${campaign?.status}). Aborting resume.`,
      );
      return;
    }

    // Check for any remaining PENDING recipients
    const pendingRecipients = await prisma.campaignRecipient.findMany({
      where: {
        campaignId,
        accountId,
        deliveryStatus: "PENDING",
      },
      select: { id: true },
    });

    if (pendingRecipients.length > 0) {
      const pendingIds = pendingRecipients.map((r) => r.id);
      const now = new Date();

      await prisma.campaignRecipient.updateMany({
        where: { id: { in: pendingIds } },
        data: { deliveryStatus: "QUEUED", queuedAt: now },
      });

      const chunkSize = 500;
      const chunkJobs = [];

      for (let i = 0; i < pendingIds.length; i += chunkSize) {
        const chunkRecipientIds = pendingIds.slice(i, i + chunkSize);
        const chunkIndex = Math.floor(i / chunkSize);

        chunkJobs.push({
          name: EmailJobActions.SEND_CAMPAIGN_CHUNK,
          data: {
            campaignId,
            accountId,
            chunkIndex,
            chunkSize,
            recipientIds: chunkRecipientIds,
          },
        });
      }

      await this.emailQueue.addBulk(chunkJobs);
    }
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

    // If it was cancelled while scheduled, abort.
    if (campaign.status === "CANCELLED") {
      this.logger.warn(
        `Scheduled campaign ${campaignId} was cancelled. Aborting.`,
      );
      return;
    }

    if (campaign.status !== "SCHEDULED") {
      this.logger.warn(
        `Campaign ${campaignId} is not in SCHEDULED state (current: ${campaign.status}). Aborting.`,
      );
      return;
    }

    // Transition to QUEUED and kick off the INITIATE_SEND process immediately
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "QUEUED" },
    });

    await this.handleInitiateSend({ campaignId, accountId });
  }
}
