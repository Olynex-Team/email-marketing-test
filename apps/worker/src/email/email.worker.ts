import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  EMAIL_QUEUE_NAME,
  EmailJobActions,
  type SendCampaignChunkPayload,
  type SendTestEmailPayload,
} from "@repo/queue";
import { EmailService } from "@repo/email";
import { prisma } from "@repo/database";
import { Logger } from "@nestjs/common";

@Processor(EMAIL_QUEUE_NAME)
export class EmailWorker extends WorkerHost {
  private readonly logger = new Logger(EmailWorker.name);

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Received job ${job.id} of type ${job.name}`);

    switch (job.name) {
      case EmailJobActions.SEND_CAMPAIGN_CHUNK as string:
        await this.handleCampaignChunk(job.data as SendCampaignChunkPayload);
        break;
      case EmailJobActions.SEND_TEST_EMAIL as string:
        await this.handleTestEmail(job.data as SendTestEmailPayload);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }

    return { status: "success" };
  }

  private async handleTestEmail(payload: SendTestEmailPayload) {
    const { campaignId, accountId, testEmail } = payload;

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
      include: { campaignContent: true },
    });

    if (
      !campaign ||
      !campaign.campaignContent?.subject ||
      !campaign.campaignContent?.htmlContent
    ) {
      this.logger.warn(
        `Missing campaign or content for test email. Campaign ID: ${campaignId}`,
      );
      return;
    }

    await this.emailService.sendEmail({
      to: testEmail,
      subject: `[TEST] ${campaign.campaignContent.subject}`,
      html: campaign.campaignContent.htmlContent,
      previewText: campaign.campaignContent.previewText || undefined,
    });
  }

  private async handleCampaignChunk(payload: SendCampaignChunkPayload) {
    const { campaignId, accountId, chunkIndex, recipientIds } = payload;
    this.logger.log(
      `Processing chunk ${chunkIndex} for campaign ${campaignId} with ${recipientIds?.length || 0} recipients`,
    );

    if (!recipientIds || recipientIds.length === 0) {
      this.logger.warn(`No recipientIds provided for chunk ${chunkIndex}`);
      return;
    }

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId, accountId },
      include: { campaignContent: true },
    });

    if (
      !campaign ||
      !campaign.campaignContent?.subject ||
      !campaign.campaignContent?.htmlContent
    ) {
      this.logger.error(
        `Missing campaign or content for send chunk. Campaign ID: ${campaignId}`,
      );
      return;
    }

    const recipients = await prisma.campaignRecipient.findMany({
      where: {
        id: { in: recipientIds },
        campaignId,
        accountId,
      },
      include: { contact: true },
    });

    if (recipients.length === 0) {
      this.logger.log(`No recipients found for chunk ${chunkIndex}`);
      return;
    }

    // Mark as sending
    await prisma.campaignRecipient.updateMany({
      where: {
        id: { in: recipients.map((r) => r.id) },
      },
      data: { deliveryStatus: "SENDING" },
    });

    const sentRecipientIds: string[] = [];
    const failedRecipients: { id: string; error?: string }[] = [];

    // Send emails
    for (const recipient of recipients) {
      const result = await this.emailService.sendEmail({
        to: recipient.contact.email,
        subject: campaign.campaignContent.subject,
        html: campaign.campaignContent.htmlContent, // TODO: Token replacement (e.g. {{firstName}})
        previewText: campaign.campaignContent.previewText || undefined,
      });

      if (result.success) {
        sentRecipientIds.push(recipient.id);
      } else {
        failedRecipients.push({
          id: recipient.id,
          error: result.error || "Email delivery failed",
        });
      }
    }

    const now = new Date();

    // Bulk update sent recipients
    if (sentRecipientIds.length > 0) {
      await prisma.campaignRecipient.updateMany({
        where: { id: { in: sentRecipientIds } },
        data: {
          deliveryStatus: "SENT",
          sentAt: now,
        },
      });
    }

    // Update failed recipients with failureReason and failedAt
    if (failedRecipients.length > 0) {
      for (const failed of failedRecipients) {
        await prisma.campaignRecipient.update({
          where: { id: failed.id },
          data: {
            deliveryStatus: "FAILED",
            failedAt: now,
            failureReason: failed.error,
          },
        });
      }
    }

    // Check if campaign is completed (no more pending/queued/sending recipients)
    const remainingCount = await prisma.campaignRecipient.count({
      where: {
        campaignId,
        deliveryStatus: { in: ["PENDING", "QUEUED", "SENDING"] },
      },
    });

    if (remainingCount === 0) {
      this.logger.log(
        `Campaign ${campaignId} finished all recipients. Determining final status.`,
      );

      const sentCount = await prisma.campaignRecipient.count({
        where: { campaignId, deliveryStatus: "SENT" },
      });

      const failedCount = await prisma.campaignRecipient.count({
        where: { campaignId, deliveryStatus: "FAILED" },
      });

      const isAllFailed = sentCount === 0 && failedCount > 0;
      const finalStatus = isAllFailed ? "FAILED" : "COMPLETED";

      await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          status: finalStatus,
          sentAt: now,
        },
      });

      // Record COMPLETED or FAILED event by Worker
      await prisma.campaignEvent.create({
        data: {
          accountId,
          campaignId,
          type: finalStatus,
          actorType: "WORKER",
          metadata: { sentCount, failedCount },
        },
      });
    }
  }
}
