import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  EMAIL_QUEUE_NAME,
  EmailJobActions,
  type SendCampaignChunkPayload,
  type SendTestEmailPayload,
  type SendTransactionalEmailPayload,
} from "@repo/queue";
import {
  EmailProviderFactory,
  decryptCredentials,
  LinkRewriteService,
  TrackingTokenGenerator,
  DatabaseSuppressionEngine,
  TemplateEngineService,
  generateUnsubscribeToken,
  type EmailProvider,
  type EmailProviderType,
} from "@repo/email";
import { prisma } from "@repo/database";
import { Logger } from "@nestjs/common";
import { OutboundWebhookDispatcherService } from "../outbound-webhook/outbound-webhook.dispatcher";

interface ResolvedSenderContext {
  emailProvider: EmailProvider;
  from: string;
  replyTo?: string;
  senderIdentityId?: string | null;
  providerId?: string | null;
}

@Processor(EMAIL_QUEUE_NAME)
export class EmailWorker extends WorkerHost {
  private readonly logger = new Logger(EmailWorker.name);
  private readonly tokenGenerator = new TrackingTokenGenerator();
  private readonly linkRewriter = new LinkRewriteService(
    prisma as any,
    this.tokenGenerator,
  );
  private readonly suppressionEngine = new DatabaseSuppressionEngine(
    prisma as any,
  );
  private readonly templateEngine = new TemplateEngineService();

  constructor(
    private readonly webhookDispatcher: OutboundWebhookDispatcherService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Received job ${job.id} of type ${job.name}`);

    switch (job.name) {
      case EmailJobActions.SEND_CAMPAIGN_CHUNK as string:
        return await this.handleCampaignChunk(job.data as SendCampaignChunkPayload);
      case EmailJobActions.SEND_TEST_EMAIL as string:
        return await this.handleTestEmail(job.data as SendTestEmailPayload);
      case EmailJobActions.SEND_TRANSACTIONAL as string:
        return await this.handleTransactionalEmail(
          job.data as SendTransactionalEmailPayload,
        );
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
        return { status: "success" };
    }
  }

  /**
   * Resolves the appropriate Sender Identity and EmailProvider for an account / campaign.
   *
   * ARCHITECTURE:
   * 1. Resolves Campaign -> Sender Identity (single source of truth for from/replyTo) -> Email Provider -> EmailProviderFactory -> Provider.
   * 2. If Campaign has no explicit senderIdentityId, falls back to the account's active default Sender Identity.
   * 3. If no sender identity exists yet (backward compatibility for legacy campaigns), falls back to the account's active default Email Provider.
   * 4. Sender details (name, email, replyTo) are resolved dynamically so future changes automatically apply.
   */
  private async resolveSenderContext(
    accountId: string,
    campaign?: { id: string; senderIdentityId?: string | null } | null,
  ): Promise<ResolvedSenderContext> {
    // 1. Try resolving specific sender identity from campaign
    let senderRecord = campaign?.senderIdentityId
      ? await prisma.senderIdentity.findFirst({
          where: {
            id: campaign.senderIdentityId,
            accountId,
            status: "VERIFIED",
            deletedAt: null,
          },
          include: { provider: true },
        })
      : null;

    // 2. If not specified or not verified, resolve account default Sender Identity
    if (!senderRecord) {
      senderRecord = await prisma.senderIdentity.findFirst({
        where: {
          accountId,
          isDefault: true,
          status: "VERIFIED",
          deletedAt: null,
        },
        include: { provider: true },
      });
    }

    // 3. If no default sender identity, resolve any active verified sender identity
    if (!senderRecord) {
      senderRecord = await prisma.senderIdentity.findFirst({
        where: {
          accountId,
          status: "VERIFIED",
          deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
        include: { provider: true },
      });
    }

    // 4. If a verified Sender Identity was found, resolve its EmailProvider
    if (senderRecord) {
      const provider = senderRecord.provider;
      if (
        !provider ||
        provider.status !== "ACTIVE" ||
        provider.deletedAt !== null
      ) {
        throw new Error(
          `Email provider associated with verified sender "${senderRecord.email}" is inactive or deleted.`,
        );
      }

      const credentials = decryptCredentials<Record<string, unknown>>(
        provider.credentials,
      );

      const emailProvider = EmailProviderFactory.create(
        provider.type as EmailProviderType,
        credentials,
      );

      return {
        emailProvider,
        from: `"${senderRecord.name}" <${senderRecord.email}>`,
        replyTo: senderRecord.replyTo || undefined,
        senderIdentityId: senderRecord.id,
        providerId: provider.id,
      };
    }

    // 5. Fallback for legacy campaigns before Sender Identities were configured:
    //    Resolve account's active default EmailProvider directly.
    const fallbackProvider = await prisma.emailProvider.findFirst({
      where: {
        accountId,
        status: "ACTIVE",
        deletedAt: null,
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });

    if (!fallbackProvider) {
      throw new Error(
        `No active email provider or verified sender identity configured for account ${accountId}. Please configure a sender identity in Settings.`,
      );
    }

    const credentials = decryptCredentials<Record<string, unknown>>(
      fallbackProvider.credentials,
    );

    const emailProvider = EmailProviderFactory.create(
      fallbackProvider.type as EmailProviderType,
      credentials,
    );

    return {
      emailProvider,
      from: "noreply@example.com",
      senderIdentityId: null,
      providerId: fallbackProvider.id,
    };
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
      this.logger.error(
        `Missing campaign or content for test email. Campaign ID: ${campaignId}`,
      );
      return;
    }

    try {
      const senderContext = await this.resolveSenderContext(
        accountId,
        campaign,
      );
      const from = senderContext.from;
      const replyTo = senderContext.replyTo;

      const result = await senderContext.emailProvider.sendEmail({
        to: testEmail,
        from,
        replyTo,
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

    const settings = await prisma.accountSettings.findUnique({
      where: { accountId },
    });

    const trackOpens = settings?.trackOpens ?? true;
    const trackClicks = settings?.trackClicks ?? true;

    // Resolve tracking domain: Sender Identity (later) -> Account Settings -> Platform Default
    let baseTrackingUrl = process.env.API_URL || "http://localhost:4000";
    if (settings?.customTrackingDomain) {
      baseTrackingUrl = settings.customTrackingDomain;
    }

    let senderContext: ResolvedSenderContext;
    try {
      senderContext = await this.resolveSenderContext(accountId, campaign);

      // Phase 5 Worker Safety Boundary: Ensure domain is still eligible for sending
      const domain = senderContext.from
        .substring(
          senderContext.from.lastIndexOf("@") + 1,
          senderContext.from.lastIndexOf(">"),
        )
        .trim()
        .toLowerCase();
      const domainRecord = await prisma.domainVerification.findFirst({
        where: { accountId, domain, deletedAt: null },
      });

      if (domainRecord) {
        if (
          domainRecord.status === "SUSPENDED" ||
          domainRecord.status === "ARCHIVED"
        ) {
          throw new Error(
            `Domain ${domain} is ${domainRecord.status.toLowerCase()} and cannot send emails.`,
          );
        }
        if (domainRecord.verificationStatus !== "VERIFIED") {
          throw new Error(`Domain ${domain} ownership is no longer verified.`);
        }
        if (!(domainRecord.purposes as string[]).includes("SENDING")) {
          throw new Error(
            `Domain ${domain} is no longer authorized for sending.`,
          );
        }
      }
      // If no domainRecord exists, it falls back to the legacy SenderIdentity VERIFIED status
      // already enforced inside resolveSenderContext.
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Failed to resolve active email provider and sender identity";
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

      // Emit immutable TrackingEvent records for failed chunk
      const failureEvents = recipients.map((recipient) => ({
        accountId,
        campaignId,
        campaignRecipientId: recipient.id,
        contactId: recipient.contactId,
        senderIdentityId: campaign.senderIdentityId || null,
        providerId: null,
        type: "FAILED" as const,
        source: "WORKER" as const,
        metadata: { error: errorMsg },
        occurredAt: now,
      }));

      await prisma.trackingEvent.createMany({
        data: failureEvents,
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

    const suppressedEmails = await this.suppressionEngine.getSuppressedEmails(
      accountId,
      recipients.map((r) => r.contact.email),
    );

    // Compile template ONCE per chunk
    let compiledTemplate: any[];
    try {
      compiledTemplate = this.templateEngine.compile(
        campaign.campaignContent.htmlContent,
      );
    } catch (error) {
      this.logger.error(
        `Failed to compile template for campaign ${campaignId}`,
      );
      const now = new Date();
      await prisma.campaignRecipient.updateMany({
        where: { id: { in: recipients.map((r) => r.id) } },
        data: {
          deliveryStatus: "FAILED",
          failedAt: now,
          failureReason: "Template compilation failed",
        },
      });
      return;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const sentRecipientIds: string[] = [];
    const failedRecipients: { id: string; error?: string }[] = [];
    const suppressedRecipients: { id: string; email: string }[] = [];
    const trackingEvents: Array<{
      accountId: string;
      campaignId: string;
      campaignRecipientId: string;
      contactId: string;
      senderIdentityId: string | null;
      providerId: string | null;
      type: "DELIVERED" | "FAILED";
      source: "WORKER";
      providerMessageId: string | null;
      metadata?: any;
      occurredAt: Date;
    }> = [];

    // Send emails with dynamic SenderIdentity From & Reply-To headers
    for (const recipient of recipients) {
      const normalizedEmail = recipient.contact.email.toLowerCase().trim();
      if (suppressedEmails.has(normalizedEmail)) {
        suppressedRecipients.push({
          id: recipient.id,
          email: recipient.contact.email,
        });
        continue;
      }

      const sendTime = new Date();

      // Generate Unsubscribe Token and URL
      const unsubToken = generateUnsubscribeToken(
        accountId,
        recipient.contactId,
        campaignId,
      );
      const unsubscribe_url = `${appUrl}/unsubscribe?token=${unsubToken}`;
      const oneClickUrl = `${baseTrackingUrl}/unsubscribe/one-click?token=${unsubToken}`;

      // Personalize HTML using Template Engine
      const templateData = {
        firstName: recipient.contact.firstName || "",
        lastName: recipient.contact.lastName || "",
        email: recipient.contact.email || "",
        unsubscribe_url,
      };

      let htmlContent = "";
      try {
        htmlContent = this.templateEngine.render(compiledTemplate, templateData);
      } catch (error) {
        this.logger.error(`Template rendering failed for recipient ${recipient.id}`);
        failedRecipients.push({
          id: recipient.id,
          error: "Template rendering failed",
        });
        continue;
      }

      // Enforce Compliance Footer Fallback
      if (!htmlContent.includes(unsubscribe_url)) {
        htmlContent += `<br><br><p style="font-size: 12px; color: #666; text-align: center;">If you no longer wish to receive these emails, you can <a href="${unsubscribe_url}">unsubscribe here</a>.</p>`;
      }

      if (trackOpens || trackClicks) {
        htmlContent = await this.linkRewriter.processEmailContent(
          htmlContent,
          {
            accountId,
            contactId: recipient.contactId,
            campaignId,
            campaignRecipientId: recipient.id,
            senderIdentityId: senderContext.senderIdentityId || undefined,
            providerId: senderContext.providerId || undefined,
          },
          {
            trackOpens,
            trackClicks,
            trackingBaseUrl: baseTrackingUrl,
          },
        );
      }

      const result = await senderContext.emailProvider.sendEmail({
        from: senderContext.from,
        replyTo: senderContext.replyTo,
        to: recipient.contact.email,
        subject: campaign.campaignContent.subject, // Consider personalizing subject too in future
        html: htmlContent,
        previewText: campaign.campaignContent.previewText || undefined,
        headers: {
          "List-Unsubscribe": `<${oneClickUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });

      if (result.success) {
        sentRecipientIds.push(recipient.id);
        trackingEvents.push({
          accountId,
          campaignId,
          campaignRecipientId: recipient.id,
          contactId: recipient.contactId,
          senderIdentityId: senderContext.senderIdentityId || null,
          providerId: senderContext.providerId || null,
          type: "DELIVERED",
          source: "WORKER",
          providerMessageId: result.messageId || null,
          metadata: { from: senderContext.from },
          occurredAt: sendTime,
        });
      } else {
        failedRecipients.push({
          id: recipient.id,
          error: result.error || "Email delivery failed",
        });
        trackingEvents.push({
          accountId,
          campaignId,
          campaignRecipientId: recipient.id,
          contactId: recipient.contactId,
          senderIdentityId: senderContext.senderIdentityId || null,
          providerId: senderContext.providerId || null,
          type: "FAILED",
          source: "WORKER",
          providerMessageId: null,
          metadata: { error: result.error || "Email delivery failed" },
          occurredAt: sendTime,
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

    if (suppressedRecipients.length > 0) {
      await prisma.campaignRecipient.updateMany({
        where: { id: { in: suppressedRecipients.map((r) => r.id) } },
        data: {
          deliveryStatus: "SUPPRESSED",
          failedAt: now,
          failureReason: "SUPPRESSED",
        },
      });

      const suppressedEvents = suppressedRecipients.map((recipient) => ({
        accountId,
        campaignId,
        campaignRecipientId: recipient.id,
        contactId: recipients.find((r) => r.id === recipient.id)!.contactId,
        senderIdentityId: senderContext.senderIdentityId || null,
        providerId: senderContext.providerId || null,
        type: "SUPPRESSED" as const,
        source: "WORKER" as const,
        metadata: { reason: "SUPPRESSED" },
        occurredAt: now,
      }));

      await prisma.trackingEvent.createMany({
        data: suppressedEvents,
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

    // Batch append tracking events
    if (trackingEvents.length > 0) {
      await prisma.trackingEvent.createMany({
        data: trackingEvents,
      });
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

  private async handleTransactionalEmail(
    payload: SendTransactionalEmailPayload,
  ) {
    const {
      transactionalEmailId,
      accountId,
      senderIdentityId,
      to,
      subject,
      html,
      replyTo,
      previewText,
      trackOpens,
      trackClicks,
    } = payload;
    this.logger.log(
      `Processing transactional email for record ${transactionalEmailId}`,
    );

    // 1. Worker State Guard
    const txEmailGuard = await prisma.transactionalEmail.findUnique({
      where: { id: transactionalEmailId },
    });

    if (!txEmailGuard || txEmailGuard.status !== "QUEUED") {
      this.logger.warn(
        `Transactional email ${transactionalEmailId} is in status '${txEmailGuard?.status}'. Aborting to prevent duplicate dispatch.`,
      );
      return { status: "skipped", reason: "not_queued" };
    }

    try {
      // 2. Resolve Sender Identity and Provider
      const senderRecord = await prisma.senderIdentity.findFirst({
        where: {
          id: senderIdentityId,
          accountId,
          status: "VERIFIED",
          deletedAt: null,
        },
        include: { provider: true },
      });

      if (
        !senderRecord ||
        !senderRecord.provider ||
        senderRecord.provider.status !== "ACTIVE"
      ) {
        throw new Error(
          "Verified sender identity or active provider not found",
        );
      }

      const credentials = decryptCredentials<Record<string, unknown>>(
        senderRecord.provider.credentials,
      );
      const emailProvider = EmailProviderFactory.create(
        senderRecord.provider.type as EmailProviderType,
        credentials,
      );
      const from = `"${senderRecord.name}" <${senderRecord.email}>`;
      const finalReplyTo = replyTo || senderRecord.replyTo || undefined;

      // 3. Track & Rewrite HTML
      let processedHtml = html;
      if (trackOpens || trackClicks) {
        processedHtml = await this.linkRewriter.processEmailContent(
          html,
          {
            accountId,
            contactId: "transactional", // Placeholder
            senderIdentityId,
            providerId: senderRecord.provider.id,
          },
          {
            trackOpens: trackOpens || false,
            trackClicks: trackClicks || false,
            trackingBaseUrl:
              process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          },
        );
      }

      // 4. Send to Provider
      const result = await emailProvider.sendEmail({
        to,
        from,
        replyTo: finalReplyTo,
        subject,
        html: processedHtml,
        previewText,
      });

      if (!result.success) {
        // Permanent Provider Failure
        const errorMsg = result.error || "Provider rejected the email without a specific error message";
        this.logger.error(`Permanent failure sending transactional email ${transactionalEmailId}: ${errorMsg}`);
        
        await prisma.$transaction([
          prisma.transactionalEmail.update({
            where: { id: transactionalEmailId },
            data: { status: "FAILED", error: errorMsg },
          }),
          prisma.transactionalEmailPayload.deleteMany({
            where: { transactionalEmailId },
          })
        ]);

        return { status: "failed", reason: "permanent" };
      }

      // 5. Update Database Success (Atomic)
      const [txEmail] = await prisma.$transaction([
        prisma.transactionalEmail.update({
          where: { id: transactionalEmailId },
          data: {
            status: "SENT",
            providerMessageId: result.messageId || null,
          },
        }),
        prisma.transactionalEmailPayload.deleteMany({
          where: { transactionalEmailId },
        })
      ]);

      // 6. Dispatch Webhook Event
      await this.webhookDispatcher.dispatch(
        accountId,
        "transactional.email.sent",
        transactionalEmailId,
        {
          id: transactionalEmailId,
          messageId: txEmail.messageId,
          to: txEmail.to,
          status: txEmail.status,
          createdAt: txEmail.createdAt.toISOString(),
        },
      );

      return { status: "success" };
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Unknown transactional email error";
      
      this.logger.error(
        `Retryable failure for transactional email ${transactionalEmailId}: ${errorMsg}`,
        error,
      );

      // We explicitly DO NOT update status to FAILED and DO NOT delete the payload here.
      // The email remains QUEUED so BullMQ can safely retry it (the worker guard will permit it).
      throw error;
    }
  }
}
