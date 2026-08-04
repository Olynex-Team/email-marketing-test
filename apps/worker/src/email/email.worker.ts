import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  EMAIL_QUEUE_NAME,
  EmailJobActions,
  type SendCampaignChunkPayload,
  type SendTestEmailPayload,
} from "@repo/queue";
import {
  EmailProviderFactory,
  decryptCredentials,
  type EmailProvider,
  type EmailProviderType,
} from "@repo/email";
import { prisma } from "@repo/database";
import { Logger } from "@nestjs/common";

@Processor(EMAIL_QUEUE_NAME)
export class EmailWorker extends WorkerHost {
  private readonly logger = new Logger(EmailWorker.name);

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

  /**
   * Resolves the appropriate EmailProvider for an account / campaign.
   *
   * ARCHITECTURE:
   * 1. When Sender Identities are implemented, resolves Campaign -> Sender Identity -> Email Provider.
   * 2. Until then, falls back to the account's active default Email Provider.
   * 3. If no active provider exists, throws a descriptive error.
   */
  private async resolveEmailProvider(
    accountId: string,
    _campaign?: { id: string } | null,
  ): Promise<EmailProvider> {
    // 1. Future hook: Check campaign.senderIdentityId -> senderIdentity.emailProviderId

    // 2. Query account's active default EmailProvider (or first active)
    const providerRecord = await prisma.emailProvider.findFirst({
      where: {
        accountId,
        status: "ACTIVE",
        deletedAt: null,
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });

    if (!providerRecord) {
      throw new Error(
        `No active email provider configured for account ${accountId}. Please configure an email provider in Settings.`,
      );
    }

    // 3. Decrypt credentials & instantiate provider
    const credentials = decryptCredentials<Record<string, unknown>>(
      providerRecord.credentials,
    );

    return EmailProviderFactory.create(
      providerRecord.type as EmailProviderType,
      credentials,
    );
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

    try {
      const emailProvider = await this.resolveEmailProvider(accountId, campaign);

      const result = await emailProvider.sendEmail({
        to: testEmail,
        subject: `[TEST] ${campaign.campaignContent.subject}`,
        html: campaign.campaignContent.htmlContent,
        previewText: campaign.campaignContent.previewText || undefined,
      });

      if (!result.success) {
        this.logger.warn(
          `Test email delivery failed for ${testEmail}: ${result.error}`,
        );
      }
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Test email sending failed";
      this.logger.error(`Error in handleTestEmail: ${errorMsg}`);
    }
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

    // Resolve email provider
    let emailProvider: EmailProvider;
    try {
      emailProvider = await this.resolveEmailProvider(accountId, campaign);
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Failed to resolve active email provider";
      this.logger.error(
        `Cannot deliver chunk ${chunkIndex} for campaign ${campaignId}: ${errorMsg}`,
      );

      const now = new Date();
      await prisma.campaignRecipient.updateMany({
        where: { id: { in: recipients.map((r) => r.id) } },
        data: {
          deliveryStatus: "FAILED",
          failedAt: now,
          failureReason: errorMsg,
        },
      });

      await this.checkCampaignCompletion(campaignId, accountId);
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
      const result = await emailProvider.sendEmail({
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

    await this.checkCampaignCompletion(campaignId, accountId);
  }

  private async checkCampaignCompletion(campaignId: string, accountId: string) {
    const remainingCount = await prisma.campaignRecipient.count({
      where: {
        campaignId,
        deliveryStatus: { in: ["PENDING", "QUEUED", "SENDING"] },
      },
    });

    if (remainingCount === 0) {
      const now = new Date();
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
