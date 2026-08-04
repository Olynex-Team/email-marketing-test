import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  CAMPAIGN_QUEUE_NAME,
  EMAIL_QUEUE_NAME,
  CampaignJobActions,
  EmailJobActions,
  type InitiateCampaignSendPayload,
  type ScheduleCampaignPayload,
  type SendCampaignChunkPayload,
} from "@repo/queue";
import { prisma } from "@repo/database";
import { Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

@Processor(CAMPAIGN_QUEUE_NAME)
export class CampaignWorker extends WorkerHost {
  private readonly logger = new Logger(CampaignWorker.name);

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
      select: { id: true },
    });

    if (pendingRecipients.length === 0) {
      this.logger.log(
        `No pending recipients for campaign ${campaignId}. Marking completed.`,
      );
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: "COMPLETED", sentAt: new Date() },
      });
      return;
    }

    const allRecipientIds = pendingRecipients.map((r) => r.id);
    const now = new Date();

    // Transition recipients: PENDING -> QUEUED and populate queuedAt timestamp
    await prisma.campaignRecipient.updateMany({
      where: {
        id: { in: allRecipientIds },
      },
      data: {
        deliveryStatus: "QUEUED",
        queuedAt: now,
      },
    });

    const chunkSize = 500;
    const chunkJobs = [];

    for (let i = 0; i < allRecipientIds.length; i += chunkSize) {
      const chunkRecipientIds = allRecipientIds.slice(i, i + chunkSize);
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
