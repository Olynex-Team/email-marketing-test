import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  EMAIL_QUEUE_NAME,
  EmailJobActions,
  type SendTestEmailPayload,
  type SendTransactionalEmailPayload,
  type SendAutomationEmailPayload,
} from "@repo/queue";
import {
  EmailProviderFactory,
  decryptCredentials,
  LinkRewriteService,
  TrackingTokenGenerator,
  DatabaseSuppressionEngine,
  TemplateEngineService,
  generateUnsubscribeToken,
  htmlToPlainText,
  formatSenderAddress,
  injectPreheaderHtml,
  injectComplianceFooterHtml,
  type EmailProvider,
  type EmailProviderType,
} from "@repo/email";
import { prisma } from "@repo/database";
import { Logger } from "@nestjs/common";
import { OutboundWebhookDispatcherService } from "../outbound-webhook/outbound-webhook.dispatcher";
import {
  buildComplianceFooterHtml,
  resolveFallbackFromAddress,
  resolveTrackingBaseUrl,
} from "./email-rendering.helper";

interface ResolvedSenderContext {
  emailProvider: EmailProvider;
  from: string;
  replyTo?: string;
  senderIdentityId?: string | null;
  providerId?: string | null;
}

// Transactional and test emails run unthrottled here. Campaign emails are handled by CampaignEmailWorker.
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
    this.logger.log(`Received job ${job.id} of type ${job.name} (Attempt: ${job.attemptsMade})`);

    switch (job.name) {

      case EmailJobActions.SEND_TEST_EMAIL as string:
        return await this.handleTestEmail(job.data as SendTestEmailPayload);
      case EmailJobActions.SEND_TRANSACTIONAL as string:
        return await this.handleTransactionalEmail(
          job.data as SendTransactionalEmailPayload,
        );
      case EmailJobActions.SEND_AUTOMATION_EMAIL as string:
        return await this.handleAutomationEmail(
          job.data as SendAutomationEmailPayload,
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
        from:
          typeof formatSenderAddress === "function"
            ? formatSenderAddress(senderRecord.name, senderRecord.email)
            : `"${senderRecord.name}" <${senderRecord.email}>`,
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

    const settings =
      typeof (prisma as any).accountSettings?.findUnique === "function"
        ? await prisma.accountSettings.findUnique({ where: { accountId } })
        : null;

    const credentials = decryptCredentials<Record<string, unknown>>(
      fallbackProvider.credentials,
    );

    const emailProvider = EmailProviderFactory.create(
      fallbackProvider.type as EmailProviderType,
      credentials,
    );

    return {
      emailProvider,
      from: resolveFallbackFromAddress(accountId, settings),
      senderIdentityId: null,
      providerId: fallbackProvider.id,
    };
  }

  private async resolveTrackingBaseUrl(accountId: string): Promise<string> {
    const settings =
      typeof (prisma as any).accountSettings?.findUnique === "function"
        ? await prisma.accountSettings.findUnique({
            where: { accountId },
            select: { customTrackingDomain: true },
          })
        : null;
    return resolveTrackingBaseUrl(settings);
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
      const [senderContext, settings] = await Promise.all([
        this.resolveSenderContext(accountId, campaign),
        typeof (prisma as any).accountSettings?.findUnique === "function"
          ? prisma.accountSettings.findUnique({ where: { accountId } })
          : Promise.resolve(null),
      ]);

      const appBaseUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const sampleUnsubUrl = `${appBaseUrl}/unsubscribe?preview=1`;
      const sampleData = {
        firstName: "Alex",
        lastName: "Tester",
        email: testEmail,
        company: settings?.organizationName || "Sample Company",
        customFields: {},
        unsubscribe_url: sampleUnsubUrl,
        unsubscribeUrl: sampleUnsubUrl,
      };

      const renderedSubject = this.templateEngine.render(
        this.templateEngine.compile(campaign.campaignContent.subject),
        sampleData,
      );
      let renderedHtml = this.templateEngine.render(
        this.templateEngine.compile(campaign.campaignContent.htmlContent),
        sampleData,
      );

      if (
        campaign.campaignContent.previewText &&
        typeof injectPreheaderHtml === "function"
      ) {
        renderedHtml = injectPreheaderHtml(
          renderedHtml,
          campaign.campaignContent.previewText,
        );
      }

      if (typeof injectComplianceFooterHtml === "function") {
        renderedHtml = injectComplianceFooterHtml(
          renderedHtml,
          buildComplianceFooterHtml(settings, sampleUnsubUrl),
        );
      }

      const plainText =
        typeof htmlToPlainText === "function"
          ? htmlToPlainText(renderedHtml)
          : undefined;

      const result = await senderContext.emailProvider.sendEmail({
        to: testEmail,
        from: senderContext.from,
        replyTo: senderContext.replyTo,
        subject: `[TEST] ${renderedSubject}`,
        html: renderedHtml,
        text: plainText,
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
      const from =
        typeof formatSenderAddress === "function"
          ? formatSenderAddress(senderRecord.name, senderRecord.email)
          : `"${senderRecord.name}" <${senderRecord.email}>`;
      const finalReplyTo = replyTo || senderRecord.replyTo || undefined;

      // 3. Track & Rewrite HTML
      let processedHtml = html;
      if (trackOpens || trackClicks) {
        const trackingBaseUrl = await this.resolveTrackingBaseUrl(accountId);
        processedHtml = await this.linkRewriter.processEmailContent(
          html,
          {
            accountId,
            transactionalEmailId,
            senderIdentityId,
            providerId: senderRecord.provider.id,
          },
          {
            trackOpens: trackOpens || false,
            trackClicks: trackClicks || false,
            trackingBaseUrl,
          },
        );
      }

      const plainText =
        (payload as any).text ||
        (typeof htmlToPlainText === "function"
          ? htmlToPlainText(processedHtml)
          : undefined);

      // 4. Send to Provider
      const result = await emailProvider.sendEmail({
        to,
        from,
        replyTo: finalReplyTo,
        subject,
        html: processedHtml,
        text: plainText,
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

  private async handleAutomationEmail(payload: SendAutomationEmailPayload) {
    const {
      executionId,
      nodeId,
      accountId,
      contactId,
      templateId,
      senderIdentityId,
    } = payload;

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, accountId, deletedAt: null },
    });

    if (!contact) {
      this.logger.warn(
        `Automation email skipped: contact ${contactId} not found in account ${accountId}.`,
      );
      return { status: "skipped", reason: "contact_not_found" };
    }

    if (contact.status !== "SUBSCRIBED") {
      this.logger.warn(
        `Automation email skipped: contact ${contact.email} status is ${contact.status}.`,
      );
      return { status: "skipped", reason: "not_subscribed" };
    }

    const suppressed = await this.suppressionEngine.getSuppressedEmails(
      accountId,
      [contact.email],
    );
    if (suppressed.has(contact.email.toLowerCase().trim())) {
      this.logger.warn(
        `Automation email skipped: contact ${contact.email} is on suppression list.`,
      );
      return { status: "skipped", reason: "suppressed" };
    }

    const [senderContext, settings, templateRecord, executionRecord] =
      await Promise.all([
        this.resolveSenderContext(accountId, {
          id: executionId,
          senderIdentityId,
        }),
        typeof (prisma as any).accountSettings?.findUnique === "function"
          ? prisma.accountSettings.findUnique({ where: { accountId } })
          : Promise.resolve(null),
        templateId && typeof (prisma as any).template?.findFirst === "function"
          ? prisma.template.findFirst({
              where: { id: templateId, accountId, deletedAt: null },
            })
          : Promise.resolve(null),
        typeof (prisma as any).workflowExecution?.findUnique === "function"
          ? (prisma as any).workflowExecution.findUnique({
              where: { id: executionId },
              select: { workflowId: true },
            })
          : Promise.resolve(null),
      ]);

    const workflowId = executionRecord?.workflowId || executionId;
    const rawSubject =
      payload.subject ||
      templateRecord?.subject ||
      templateRecord?.name ||
      "Automated Update";
    const rawHtml = payload.html || templateRecord?.content || "";
    const previewText =
      (payload as any).previewText || templateRecord?.previewText || undefined;

    if (!rawHtml.trim()) {
      this.logger.warn(
        `Automation email skipped: empty HTML content for execution ${executionId}, node ${nodeId}.`,
      );
      return { status: "skipped", reason: "empty_content" };
    }

    const appBaseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const trackingBaseUrl = resolveTrackingBaseUrl(settings);

    const unsubToken = generateUnsubscribeToken(
      accountId,
      contact.id,
      workflowId,
    );
    const unsubscribeUrl = `${appBaseUrl}/unsubscribe?token=${unsubToken}`;
    const oneClickUrl = `${trackingBaseUrl}/api/unsubscribe/one-click?token=${unsubToken}`;

    const customFields =
      contact.customFields &&
      typeof contact.customFields === "object" &&
      !Array.isArray(contact.customFields)
        ? (contact.customFields as Record<string, unknown>)
        : {};

    const templateData = {
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      email: contact.email,
      company: contact.company || "",
      customFields,
      unsubscribe_url: unsubscribeUrl,
      unsubscribeUrl,
    };

    const renderedSubject = this.templateEngine.render(
      this.templateEngine.compile(rawSubject),
      templateData,
    );
    let renderedHtml = this.templateEngine.render(
      this.templateEngine.compile(rawHtml),
      templateData,
    );

    if (previewText && typeof injectPreheaderHtml === "function") {
      renderedHtml = injectPreheaderHtml(renderedHtml, previewText);
    }

    if (typeof injectComplianceFooterHtml === "function") {
      renderedHtml = injectComplianceFooterHtml(
        renderedHtml,
        buildComplianceFooterHtml(settings, unsubscribeUrl),
      );
    }

    const trackedHtml = await this.linkRewriter.processEmailContent(
      renderedHtml,
      {
        accountId,
        contactId: contact.id,
        senderIdentityId: senderContext.senderIdentityId || undefined,
        providerId: senderContext.providerId || undefined,
      },
      {
        trackOpens: settings?.trackOpens ?? true,
        trackClicks: settings?.trackClicks ?? true,
        trackingBaseUrl,
      },
    );

    const plainText =
      typeof htmlToPlainText === "function"
        ? htmlToPlainText(trackedHtml)
        : undefined;

    const result = await senderContext.emailProvider.sendEmail({
      to: contact.email,
      from: senderContext.from,
      replyTo: senderContext.replyTo,
      subject: renderedSubject,
      html: trackedHtml,
      text: plainText,
      previewText: previewText || undefined,
      headers: {
        "List-Unsubscribe": `<${oneClickUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    if (!result.success) {
      throw new Error(
        result.error || "Failed to send automation email via provider",
      );
    }

    if (typeof (prisma as any).trackingEvent?.create === "function") {
      await prisma.trackingEvent.create({
        data: {
          accountId,
          contactId: contact.id,
          senderIdentityId: senderContext.senderIdentityId || null,
          providerId: senderContext.providerId || null,
          type: "SENT",
          source: "WORKER",
          providerMessageId: result.messageId || null,
          metadata: {
            workflowId,
            executionId,
            nodeId,
            automation: true,
          },
          occurredAt: new Date(),
        },
      });
    }

    return { status: "success", messageId: result.messageId };
  }
}
