import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import {
  CAMPAIGN_EMAIL_QUEUE_NAME,
  EmailJobActions,
  type SendCampaignEmailPayload,
} from "@repo/queue";
import {
  DatabaseSuppressionEngine, 
  LinkRewriteService, 
  TrackingTokenGenerator,
  TemplateEngineService,
  EmailProviderFactory,
  decryptCredentials,
  generateUnsubscribeToken,
  htmlToPlainText,
  formatSenderAddress,
  injectPreheaderHtml,
  injectComplianceFooterHtml,
  type EmailProvider,
  type EmailProviderType,
} from "@repo/email";
import {
  buildComplianceFooterHtml,
  resolveFallbackFromAddress,
  resolveTrackingBaseUrl,
} from "./email-rendering.helper";
import { prisma, resolveTenantId } from "@repo/database";
import { Logger } from "@nestjs/common";

interface ResolvedSenderContext {
  emailProvider: EmailProvider;
  from: string;
  replyTo?: string;
  senderIdentityId?: string | null;
  providerId?: string | null;
}

interface CampaignExecutionContext {
  campaign: any;
  senderContext: ResolvedSenderContext;
  settings: any;
  compiledTemplate: any[];
  suppressions: Set<string>;
  initializedAt: number;
}

@Processor(CAMPAIGN_EMAIL_QUEUE_NAME, {
  concurrency: process.env.CAMPAIGN_EMAIL_WORKER_CONCURRENCY ? parseInt(process.env.CAMPAIGN_EMAIL_WORKER_CONCURRENCY, 10) : 10,
  limiter: {
    max: process.env.CAMPAIGN_PROVIDER_RATE_LIMIT ? parseInt(process.env.CAMPAIGN_PROVIDER_RATE_LIMIT, 10) : 14,
    duration: 1000,
  }
})
export class CampaignEmailWorker extends WorkerHost {
  private readonly logger = new Logger(CampaignEmailWorker.name);
  private readonly tokenGenerator = new TrackingTokenGenerator();
  private readonly linkRewriter = new LinkRewriteService(
    prisma as any,
    this.tokenGenerator,
  );
  private readonly suppressionEngine = new DatabaseSuppressionEngine(
    prisma as any,
  );
  private readonly templateEngine = new TemplateEngineService();
  
  private readonly contextCache = new Map<string, CampaignExecutionContext>();

  constructor() {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Received job ${job.id} of type ${job.name} (Attempt: ${job.attemptsMade})`);

    switch (job.name) {
      case EmailJobActions.SEND_CAMPAIGN_EMAIL as string:
        return await this.handleCampaignEmail(job, job.data as SendCampaignEmailPayload);
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
        return { status: "success" };
    }
  }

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

    const credentials = decryptCredentials<Record<string, unknown>>(
      fallbackProvider.credentials,
    );

    const emailProvider = EmailProviderFactory.create(
      fallbackProvider.type as EmailProviderType,
      credentials,
    );

    const settings =
      typeof (prisma as any).accountSettings?.findUnique === "function"
        ? await prisma.accountSettings.findUnique({ where: { accountId } })
        : null;

    return {
      emailProvider,
      from: resolveFallbackFromAddress(accountId, settings),
      senderIdentityId: null,
      providerId: fallbackProvider.id,
    };
  }

  private async getCampaignContext(accountId: string, campaignId: string): Promise<CampaignExecutionContext> {
    const cacheKey = `${accountId}:${campaignId}`;
    let context = this.contextCache.get(cacheKey);

    // TTL check: expire after 5 minutes
    if (context && Date.now() - context.initializedAt > 5 * 60 * 1000) {
      this.contextCache.delete(cacheKey);
      context = undefined;
    }

    if (!context) {
      this.logger.log(`Building execution context for campaign ${campaignId}`);
      
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId, accountId },
        include: { campaignContent: true },
      });

      if (!campaign || !campaign.campaignContent?.subject || !campaign.campaignContent?.htmlContent) {
        throw new Error(`Missing campaign or content for campaign ${campaignId}`);
      }

      const senderContext = await this.resolveSenderContext(accountId, campaign);

      const domain = senderContext.from
        .substring(
          senderContext.from.lastIndexOf("@") + 1,
          senderContext.from.lastIndexOf(">")
        )
        .trim()
        .toLowerCase();
        
      const domainRecord = await prisma.domainVerification.findFirst({
        where: { accountId, domain, deletedAt: null },
      });

      if (domainRecord) {
        if (domainRecord.status === "SUSPENDED" || domainRecord.status === "ARCHIVED") {
          throw new Error(`Domain ${domain} is ${domainRecord.status.toLowerCase()} and cannot send emails.`);
        }
        if (domainRecord.verificationStatus !== "VERIFIED") {
          throw new Error(`Domain ${domain} ownership is no longer verified.`);
        }
        if (!(domainRecord.purposes as string[]).includes("SENDING")) {
          throw new Error(`Domain ${domain} is no longer authorized for sending.`);
        }
      }

      const settings = await prisma.accountSettings.findUnique({
        where: { accountId },
      }) || { trackOpens: true, trackClicks: true, customTrackingDomain: null };

      const compiledTemplate = this.templateEngine.compile(
        campaign.campaignContent.htmlContent
      );

      const suppressions = await this.suppressionEngine.getWorkspaceSuppressions(accountId);

      context = {
        campaign,
        senderContext,
        settings,
        compiledTemplate,
        suppressions,
        initializedAt: Date.now(),
      };

      this.contextCache.set(cacheKey, context);
    }

    return context;
  }

  private isRetryableProviderError(error: unknown): boolean {
    if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      const name = error.name.toLowerCase();
      return (
        name.includes("throttling") ||
        msg.includes("throttle") ||
        msg.includes("429") ||
        msg.includes("rate limit") ||
        msg.includes("timeout") ||
        msg.includes("502") ||
        msg.includes("503") ||
        msg.includes("504") ||
        msg.includes("ECONNRESET")
      );
    }
    return false;
  }

  private async handleCampaignEmail(job: Job, payload: SendCampaignEmailPayload) {
    let { campaignId, accountId, campaignRecipientId } = payload;
    
    try {
      const canonicalAccountId = await resolveTenantId(prisma, accountId);
      if (canonicalAccountId !== accountId) {
        this.logger.warn({
          msg: "Legacy tenant resolved in CampaignEmailWorker",
          queue: CAMPAIGN_EMAIL_QUEUE_NAME,
          jobId: job.id,
          legacyId: accountId,
          canonicalWorkspaceId: canonicalAccountId
        });
        accountId = canonicalAccountId;
      }
    } catch (err: any) {
      this.logger.error(`Failed to resolve tenant for accountId ${accountId}: ${err.message}`);
      throw err;
    }

    this.logger.log(
      `Processing campaign email for campaign ${campaignId}, recipient ${campaignRecipientId}`
    );

    const recipient = await prisma.campaignRecipient.findUnique({
      where: { id: campaignRecipientId, campaignId, accountId },
      include: { contact: true },
    });

    if (!recipient) {
      this.logger.warn(`Recipient ${campaignRecipientId} not found`);
      return;
    }

    // Worker Guard: Check terminal state
    if (["SENT", "FAILED", "SUPPRESSED", "SKIPPED"].includes(recipient.deliveryStatus)) {
      this.logger.warn(`Recipient ${campaignRecipientId} already processed (status: ${recipient.deliveryStatus}). Skipping.`);
      return;
    }

    // Retrieve Campaign Execution Context (Stage A Optimization)
    let context: CampaignExecutionContext;
    try {
      context = await this.getCampaignContext(accountId, campaignId);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Failed to load campaign context";
      this.logger.error(`Cannot deliver to recipient ${recipient.id}: ${errorMsg}`);
      await this.markRecipientFailed(recipient.id, errorMsg);
      await this.checkCampaignCompletion(campaignId, accountId);
      return;
    }

    const campaign = context.campaign;

    // Check if campaign has been paused or cancelled since this job was queued
    const freshCampaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { status: true },
    });

    if (!freshCampaign || freshCampaign.status === 'PAUSED' || freshCampaign.status === 'CANCELLED') {
      this.logger.log(
        `Campaign ${campaignId} is ${freshCampaign?.status || 'not found'} — skipping recipient ${campaignRecipientId}.`,
      );
      return;
    }

    // Final fresh suppression + contact status check before dispatch
    const suppressedEmails = context.suppressions;
    const normalizedEmail = recipient.contact.email.toLowerCase().trim();
    const liveSuppression =
      typeof (prisma as any).suppressionRecord?.findFirst === "function"
        ? await (prisma as any).suppressionRecord.findFirst({
            where: { accountId, email: normalizedEmail, active: true },
            select: { id: true },
          })
        : null;
    const contactStatusBlocked = Boolean(
      (recipient.contact as any).status &&
      (recipient.contact as any).status !== "SUBSCRIBED",
    );

    if (
      suppressedEmails.has(normalizedEmail) ||
      Boolean(liveSuppression) ||
      contactStatusBlocked
    ) {
      this.logger.log(`Recipient ${campaignRecipientId} is suppressed. Skipping.`);
      const now = new Date();
      await prisma.campaignRecipient.update({
        where: { id: recipient.id },
        data: {
          deliveryStatus: "SUPPRESSED",
          failedAt: now,
          failureReason: "SUPPRESSED",
        },
      });

      await prisma.trackingEvent.create({
        data: {
          accountId,
          campaignId,
          campaignRecipientId: recipient.id,
          contactId: recipient.contactId,
          senderIdentityId: campaign.senderIdentityId || null,
          providerId: null,
          type: "SUPPRESSED",
          source: "WORKER",
          metadata: { reason: "SUPPRESSED" },
          occurredAt: now,
        }
      });
      await this.checkCampaignCompletion(campaignId, accountId, context);
      return;
    }

    // Daily warm-up / send cap + live bounce/complaint auto-pause guardhouses
    const settings = context.settings;
    if (
      settings &&
      (settings.warmupEnabled ||
        (settings.dailySendLimit && settings.dailySendLimit > 0)) &&
      typeof (prisma as any).trackingEvent?.count === "function"
    ) {
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const sentToday = await (prisma as any).trackingEvent.count({
        where: {
          accountId,
          type: { in: ["SENT", "DELIVERED"] },
          occurredAt: { gte: startOfDay },
        },
      });
      const limit = Number(settings.dailySendLimit || 0);
      if (limit > 0 && sentToday >= limit) {
        const msg = `Daily workspace send limit (${limit}) reached during warmup/throttling.`;
        this.logger.warn(`${msg} Deferring/failing recipient ${recipient.id}.`);
        await this.markRecipientFailed(recipient.id, msg);
        return;
      }
    }

    if (
      settings &&
      typeof (prisma as any).trackingEvent?.count === "function"
    ) {
      const [campaignSent, campaignBounces, campaignComplaints] =
        await Promise.all([
          (prisma as any).trackingEvent.count({
            where: {
              accountId,
              campaignId,
              type: { in: ["SENT", "DELIVERED"] },
            },
          }),
          (prisma as any).trackingEvent.count({
            where: {
              accountId,
              campaignId,
              type: { in: ["BOUNCED", "HARD_BOUNCE"] },
            },
          }),
          (prisma as any).trackingEvent.count({
            where: {
              accountId,
              campaignId,
              type: { in: ["COMPLAINED", "SPAM"] },
            },
          }),
        ]);

      if (campaignSent >= 20) {
        const bounceRate = (campaignBounces / campaignSent) * 100;
        const complaintRate = (campaignComplaints / campaignSent) * 100;
        const maxBounce = Number(settings.bounceRatePauseThreshold ?? 5.0);
        const maxComplaint = Number(settings.complaintRatePauseThreshold ?? 0.5);

        if (bounceRate >= maxBounce || complaintRate >= maxComplaint) {
          const reason =
            complaintRate >= maxComplaint
              ? `Auto-paused: complaint rate ${complaintRate.toFixed(2)}% >= ${maxComplaint}% threshold`
              : `Auto-paused: bounce rate ${bounceRate.toFixed(2)}% >= ${maxBounce}% threshold`;
          this.logger.error(`${reason} for campaign ${campaignId}`);
          await prisma.campaign.update({
            where: { id: campaignId },
            data: { status: "PAUSED" },
          });
          if (typeof (prisma as any).campaignEvent?.create === "function") {
            await (prisma as any).campaignEvent.create({
              data: {
                accountId,
                campaignId,
                type: "PAUSED",
                actorType: "SYSTEM",
                metadata: { reason, bounceRate, complaintRate },
              },
            });
          }
          return;
        }
      }
    }

    // Resolve Provider from context cache
    const senderContext = context.senderContext;

    // Compile & render template
    let htmlContent = "";
    try {
      const compiledTemplate = context.compiledTemplate;
      
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const unsubToken = generateUnsubscribeToken(
        accountId,
        recipient.contactId,
        campaignId
      );
      const unsubscribe_url = `${appUrl}/unsubscribe?token=${unsubToken}`;
      const normalizedTrackingBase = resolveTrackingBaseUrl(settings);
      const oneClickUrl = `${normalizedTrackingBase}/api/unsubscribe/one-click?token=${unsubToken}`;

      const customFields =
        (recipient.contact as any).customFields &&
        typeof (recipient.contact as any).customFields === "object" &&
        !Array.isArray((recipient.contact as any).customFields)
          ? ((recipient.contact as any).customFields as Record<string, unknown>)
          : {};
      const templateData = {
        firstName: recipient.contact.firstName || "",
        lastName: recipient.contact.lastName || "",
        email: recipient.contact.email || "",
        company: (recipient.contact as any).company || "",
        customFields,
        unsubscribe_url,
        unsubscribeUrl: unsubscribe_url,
      };

      const compiledSubject = this.templateEngine.compile(
        campaign.campaignContent.subject || "",
      );
      const renderedSubject = this.templateEngine.render(
        compiledSubject,
        templateData,
      );
      htmlContent = this.templateEngine.render(compiledTemplate, templateData);

      const trackOpens = settings?.trackOpens ?? true;
      const trackClicks = settings?.trackClicks ?? true;
      const trackingDomain = normalizedTrackingBase;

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
            trackingBaseUrl: trackingDomain,
          }
        );
      }

      // Mark as SENDING right before provider dispatch
      await prisma.campaignRecipient.update({
        where: { id: recipient.id },
        data: { deliveryStatus: "SENDING" },
      });

      const sendTime = new Date();
      const renderedHtmlWithMeta = (() => {
        let out = htmlContent;
        if (
          campaign.campaignContent?.previewText &&
          typeof injectPreheaderHtml === "function"
        ) {
          out = injectPreheaderHtml(out, campaign.campaignContent.previewText);
        }
        if (typeof injectComplianceFooterHtml === "function") {
          const footerHtml = buildComplianceFooterHtml(settings, unsubscribe_url);
          out = injectComplianceFooterHtml(out, footerHtml);
        } else if (!out.includes(unsubscribe_url)) {
          out += `<br><br><p style="font-size: 12px; color: #666; text-align: center;">If you no longer wish to receive these emails, you can <a href="${unsubscribe_url}">unsubscribe here</a>.</p>`;
        }
        return out;
      })();

      const renderedText = (campaign.campaignContent as any)?.textContent
        ? this.templateEngine.render(
            this.templateEngine.compile(
              (campaign.campaignContent as any).textContent,
            ),
            templateData,
          )
        : typeof htmlToPlainText === "function"
          ? htmlToPlainText(renderedHtmlWithMeta)
          : undefined;

      const senderEmailOnly =
        senderContext.from.match(/<([^>]+)>/)?.[1] || senderContext.from;
      const senderDomain = senderEmailOnly.split("@")[1]?.trim() || "localhost";
      const listUnsubscribeHeader = `<mailto:unsubscribe@${senderDomain}>, <${oneClickUrl}>`;

      const result = await senderContext.emailProvider.sendEmail({
        from: senderContext.from,
        replyTo: senderContext.replyTo,
        to: recipient.contact.email,
        subject: renderedSubject,
        html: renderedHtmlWithMeta,
        text: renderedText,
        previewText: campaign.campaignContent.previewText || undefined,
        headers: {
          "List-Unsubscribe": listUnsubscribeHeader,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });

      if (result.success) {
        await prisma.campaignRecipient.update({
          where: { id: recipient.id },
          data: {
            deliveryStatus: "SENT",
            sentAt: sendTime,
          },
        });

        await prisma.trackingEvent.create({
          data: {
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
          },
        });
      } else {
        throw new Error(result.error || "Email delivery failed (Provider Error)");
      }

    } catch (error) {
      const isRetryable = this.isRetryableProviderError(error);
      const attempts = job.attemptsMade;
      const maxAttempts = job.opts.attempts || 3;
      const errorMsg = error instanceof Error ? error.message : "Unknown error";

      if (isRetryable && attempts < maxAttempts) {
        this.logger.warn(`Provider throttle/transient error for recipient ${recipient.id}: ${errorMsg}. Retrying...`);
        // Throwing will trigger BullMQ backoff retry and retain job
        throw error;
      } else {
        this.logger.error(`Permanent failure or max retries reached for recipient ${recipient.id}: ${errorMsg}`);
        await this.markRecipientFailed(recipient.id, errorMsg);
        
        await prisma.trackingEvent.create({
          data: {
            accountId,
            campaignId,
            campaignRecipientId: recipient.id,
            contactId: recipient.contactId,
            senderIdentityId: senderContext?.senderIdentityId || null,
            providerId: senderContext?.providerId || null,
            type: "FAILED",
            source: "WORKER",
            metadata: { error: errorMsg, retryExhausted: !isRetryable },
            occurredAt: new Date(),
          },
        });
        
        // Let it throw to move to 'failed' queue
        throw error;
      }
    } finally {
      await this.checkCampaignCompletion(campaignId, accountId, context);
    }
  }

  private async markRecipientFailed(id: string, reason: string) {
    await prisma.campaignRecipient.update({
      where: { id },
      data: {
        deliveryStatus: "FAILED",
        failedAt: new Date(),
        failureReason: reason,
      },
    });
  }

  private async checkCampaignCompletion(
    campaignId: string, 
    accountId: string,
    context?: CampaignExecutionContext
  ) {
    if (context && (context.campaign?.audienceSnapshot as any)?.recipientCount) {
      try {
        const redis = await this.worker.client as any;
        const key = `campaign_processed:${campaignId}`;
        const lockKey = `lock:campaign_processed:${campaignId}`;

        const exists = await redis.exists(key);
        if (!exists) {
          const acquired = await redis.set(lockKey, '1', 'NX', 'EX', 10);
          if (acquired) {
            const doubleCheck = await redis.exists(key);
            if (!doubleCheck) {
              const terminalCount = await prisma.campaignRecipient.count({
                where: {
                  campaignId,
                  deliveryStatus: { in: ["SENT", "FAILED", "SUPPRESSED"] },
                },
              });
              // Initialize with terminal count minus 1 (since the subsequent incr covers this job)
              const initialVal = Math.max(0, terminalCount - 1);
              await redis.set(key, initialVal, 'EX', 86400);
            }
            await redis.del(lockKey);
          }
        }

        const processed = await redis.incr(key);
        if (processed === 1) {
          await redis.expire(key, 86400);
        }

        const total = (context.campaign.audienceSnapshot as any).recipientCount;
        if (processed < total) {
          // Debounce: we can randomly check 1% of the time just in case of drift
          if (Math.random() > 0.01) {
            return;
          }
        }
      } catch (err) {
        this.logger.warn(`Redis increment failed for completion check: ${err}`);
        // Fallback to heavy count if Redis fails
      }
    }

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
// trigger restart

// trigger restart 15

// trigger restart 20

// trigger restart 15 dual
