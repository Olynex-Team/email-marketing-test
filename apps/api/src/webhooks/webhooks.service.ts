import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Logger,
  Optional,
} from '@nestjs/common';
import { prisma, TrackingEventType } from '@repo/database';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  WEBHOOK_QUEUE_NAME,
  WEBHOOK_DLQ_NAME,
  WebhookJobActions,
  ProcessWebhookEventsPayload,
  DeadLetterWebhookPayload,
  WebhookRawEventPayload,
} from '@repo/queue';
import { TrackingService } from '../tracking/tracking.service';
import {
  ProviderWebhookHandler,
  WebhookRequestContext,
} from './interfaces/provider-webhook-handler.interface';
import { AwsSesWebhookHandler } from './handlers/aws-ses.handler';
import { PostmarkWebhookHandler } from './handlers/postmark.handler';
import { ResendWebhookHandler } from './handlers/resend.handler';
import { ProviderMessageResolver } from './resolvers/provider-message-resolver.service';
import { WebhookReplayCacheService } from './services/webhook-replay-cache.service';
import { WebhookMetricsService } from './services/webhook-metrics.service';
import {
  NormalizedEvent,
  WebhookProcessingResult,
} from './dto/normalized-event.dto';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);
  private readonly handlers = new Map<string, ProviderWebhookHandler>();

  constructor(
    private readonly awsSesHandler: AwsSesWebhookHandler,
    private readonly postmarkHandler: PostmarkWebhookHandler,
    private readonly resendHandler: ResendWebhookHandler,
    private readonly messageResolver: ProviderMessageResolver,
    private readonly trackingService: TrackingService,
    private readonly replayCache: WebhookReplayCacheService,
    private readonly metrics: WebhookMetricsService,
    @Optional()
    @InjectQueue(WEBHOOK_QUEUE_NAME)
    private readonly webhookQueue?: Queue,
    @Optional()
    @InjectQueue(WEBHOOK_DLQ_NAME)
    private readonly webhookDlq?: Queue,
  ) {
    this.registerHandler(this.awsSesHandler);
    this.registerHandler(this.postmarkHandler);
    this.registerHandler(this.resendHandler);
  }

  private registerHandler(handler: ProviderWebhookHandler) {
    this.handlers.set(handler.providerName.toUpperCase(), handler);
  }

  /**
   * Main entry point for inbound webhook requests.
   * Fast acknowledgment: verifies, normalizes, checks replay, and enqueues asynchronously.
   */
  async handleIncomingWebhook(
    providerName: string,
    context: WebhookRequestContext,
  ): Promise<WebhookProcessingResult | any> {
    const key = providerName.toUpperCase();
    const handler = this.handlers.get(key);

    if (!handler) {
      this.metrics.recordRejected(providerName, 'Unsupported provider');
      throw new NotFoundException(
        `Unsupported email webhook provider: ${providerName}`,
      );
    }

    this.metrics.recordReceived(providerName);

    // 1. Signature & Request Verification
    const verification = await handler.verify(context);
    if (!verification.isValid) {
      const reason =
        verification.reason ||
        'Webhook signature or secret verification failed.';
      this.metrics.recordRejected(providerName, reason);
      this.logger.warn(
        `Rejected invalid webhook request for provider ${providerName}: ${reason}`,
      );
      throw new UnauthorizedException(reason);
    }

    // 2. Handle control messages (e.g. AWS SNS SubscriptionConfirmation)
    if (verification.isControlMessage) {
      this.metrics.recordVerified(providerName);
      return (
        verification.controlResponse || {
          success: true,
          message: 'Control message processed.',
        }
      );
    }

    this.metrics.recordVerified(providerName);

    // 3. Normalize vendor-specific payload into standard events
    const rawNormalized = await handler.normalize(context);
    if (!rawNormalized || rawNormalized.length === 0) {
      return {
        success: true,
        provider: providerName,
        processedCount: 0,
        enqueued: false,
        message: 'No supported tracking events in payload.',
      };
    }

    // 4. Replay Cache Filtering
    const validEvents: NormalizedEvent[] = [];
    let ignoredCount = 0;

    for (const event of rawNormalized) {
      if (event.providerEventId) {
        const isReplay = await this.replayCache.isReplay(
          event.provider,
          event.providerEventId,
        );
        if (isReplay) {
          this.metrics.recordReplayed(providerName);
          ignoredCount++;
          continue;
        }
      }
      validEvents.push(event);
    }

    if (validEvents.length === 0) {
      return {
        success: true,
        provider: providerName,
        processedCount: 0,
        enqueued: false,
        ignoredCount,
        message: 'All events in payload were duplicate or replayed.',
      };
    }

    // 5. Enqueue to Webhook Queue (or process directly if queue is unavailable/testing)
    if (this.webhookQueue) {
      const serializedEvents: WebhookRawEventPayload[] = validEvents.map(
        (e) => ({
          provider: e.provider,
          providerEventId: e.providerEventId,
          providerMessageId: e.providerMessageId,
          type: e.type,
          recipientEmail: e.recipientEmail,
          occurredAt: e.occurredAt.toISOString(),
          metadata: e.metadata,
          accountId: e.accountId,
        }),
      );

      const queuePayload: ProcessWebhookEventsPayload = {
        provider: providerName,
        accountId: context.accountId,
        receivedAt: new Date().toISOString(),
        events: serializedEvents,
      };

      await this.webhookQueue.add(
        WebhookJobActions.PROCESS_EVENTS,
        queuePayload,
      );
      this.logger.log(
        `Enqueued ${validEvents.length} webhook event(s) for ${providerName}`,
      );

      return {
        success: true,
        provider: providerName,
        processedCount: validEvents.length,
        enqueued: true,
        ignoredCount,
      };
    }

    // Direct synchronous fallback (for test environments without BullMQ worker running)
    let processed = 0;
    for (const ev of validEvents) {
      await this.processSingleEvent(ev);
      processed++;
    }

    return {
      success: true,
      provider: providerName,
      processedCount: processed,
      enqueued: false,
      ignoredCount,
    };
  }

  /**
   * Process a single normalized event: resolve platform entities and append immutable TrackingEvent
   */
  async processSingleEvent(event: NormalizedEvent): Promise<boolean> {
    try {
      const resolved = await this.messageResolver.resolve(event);

      if (!resolved) {
        // Failed to resolve account/contact -> route to Dead-Letter Queue
        await this.routeToDlq(
          event,
          'Failed to resolve tenant account or contact',
        );
        return false;
      }

      if (resolved.isDuplicate) {
        this.metrics.recordReplayed(event.provider);
        return true;
      }

      // Append immutable TrackingEvent
      await this.trackingService.createEvent(resolved.accountId, {
        campaignId: resolved.campaignId || undefined,
        campaignRecipientId: resolved.campaignRecipientId || undefined,
        contactId: resolved.contactId,
        senderIdentityId: resolved.senderIdentityId || undefined,
        providerId: resolved.providerId || undefined,
        type: resolved.type,
        source: 'WEBHOOK',
        providerMessageId: resolved.providerMessageId || undefined,
        metadata: resolved.metadata,
        occurredAt: resolved.occurredAt,
      });

      await this.applySyncSideEffects(event, resolved);

      this.metrics.recordProcessed(event.provider);
      return true;
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Unknown tracking event creation error';
      this.logger.error(`Error processing webhook event: ${errMsg}`, error);
      await this.routeToDlq(event, errMsg);
      return false;
    }
  }

  private async applySyncSideEffects(
    event: NormalizedEvent,
    resolved: {
      accountId: string;
      contactId: string;
      campaignRecipientId?: string | null;
      type: TrackingEventType;
      occurredAt: Date;
    },
  ): Promise<void> {
    if (!prisma) return;

    try {
      const recipientStatusMap: Partial<Record<string, string>> = {
        DELIVERED: 'DELIVERED',
        BOUNCED: 'BOUNCED',
        HARD_BOUNCE: 'BOUNCED',
        SOFT_BOUNCE: 'SOFT_BOUNCED',
        COMPLAINED: 'COMPLAINED',
        SPAM: 'COMPLAINED',
        UNSUBSCRIBED: 'UNSUBSCRIBED',
        FAILED: 'FAILED',
        DROPPED: 'FAILED',
      };

      const nextRecipientStatus = recipientStatusMap[resolved.type];
      if (
        resolved.campaignRecipientId &&
        nextRecipientStatus &&
        typeof (prisma as any).campaignRecipient?.updateMany === 'function'
      ) {
        await (prisma as any).campaignRecipient.updateMany({
          where: {
            id: resolved.campaignRecipientId,
            accountId: resolved.accountId,
          },
          data: { deliveryStatus: nextRecipientStatus },
        });
      }

      if (
        (resolved.type === TrackingEventType.OPENED ||
          resolved.type === TrackingEventType.CLICKED ||
          resolved.type === TrackingEventType.REPLIED) &&
        typeof (prisma as any).contact?.updateMany === 'function'
      ) {
        await (prisma as any).contact.updateMany({
          where: { id: resolved.contactId, accountId: resolved.accountId },
          data: { lastEngagedAt: resolved.occurredAt },
        });
        return;
      }

      let suppressionReason: string | null = null;
      let contactStatus: string | null = null;

      if (
        resolved.type === TrackingEventType.BOUNCED ||
        resolved.type === TrackingEventType.HARD_BOUNCE
      ) {
        suppressionReason = 'HARD_BOUNCE';
        contactStatus = 'BOUNCED';
      } else if (
        resolved.type === TrackingEventType.COMPLAINED ||
        resolved.type === TrackingEventType.SPAM
      ) {
        suppressionReason = 'COMPLAINT';
        contactStatus = 'COMPLAINED';
      } else if (resolved.type === TrackingEventType.UNSUBSCRIBED) {
        suppressionReason = 'UNSUBSCRIBED';
        contactStatus = 'UNSUBSCRIBED';
      } else if (
        resolved.type === TrackingEventType.SOFT_BOUNCE &&
        typeof (prisma as any).trackingEvent?.count === 'function'
      ) {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentSoftBounces = await (prisma as any).trackingEvent.count({
          where: {
            accountId: resolved.accountId,
            contactId: resolved.contactId,
            type: TrackingEventType.SOFT_BOUNCE,
            occurredAt: { gte: thirtyDaysAgo },
          },
        });
        if (recentSoftBounces >= 3) {
          suppressionReason = 'HARD_BOUNCE';
          contactStatus = 'BOUNCED';
        }
      }

      if (
        contactStatus &&
        typeof (prisma as any).contact?.updateMany === 'function'
      ) {
        await (prisma as any).contact.updateMany({
          where: { id: resolved.contactId, accountId: resolved.accountId },
          data: { status: contactStatus },
        });
      }

      if (
        suppressionReason &&
        typeof (prisma as any).suppressionRecord?.upsert === 'function'
      ) {
        let email = event.recipientEmail;
        if (!email && typeof (prisma as any).contact?.findFirst === 'function') {
          const contact = await (prisma as any).contact.findFirst({
            where: { id: resolved.contactId, accountId: resolved.accountId },
            select: { email: true },
          });
          email = contact?.email;
        }
        if (email) {
          const normalizedEmail = email.toLowerCase().trim();
          await (prisma as any).suppressionRecord.upsert({
            where: {
              accountId_email: {
                accountId: resolved.accountId,
                email: normalizedEmail,
              },
            },
            update: {
              reason: suppressionReason,
              source: resolved.type,
            },
            create: {
              accountId: resolved.accountId,
              email: normalizedEmail,
              reason: suppressionReason,
              source: resolved.type,
            },
          });
        }
      }
    } catch (err) {
      this.logger.warn(
        `Sync webhook side-effect update failed cleanly: ${(err as Error).message}`,
      );
    }
  }

  /**
   * Routes unresolved or failed webhook events to the dead-letter queue for future replay/inspection
   */
  async routeToDlq(event: NormalizedEvent, errorReason: string): Promise<void> {
    this.metrics.recordDeadLettered(event.provider);
    this.logger.warn(
      `Routing webhook event to DLQ: [${event.provider}] ${errorReason}`,
    );

    if (this.webhookDlq) {
      const dlqPayload: DeadLetterWebhookPayload = {
        provider: event.provider,
        accountId: event.accountId,
        event: {
          provider: event.provider,
          providerEventId: event.providerEventId,
          providerMessageId: event.providerMessageId,
          type: event.type,
          recipientEmail: event.recipientEmail,
          occurredAt: event.occurredAt.toISOString(),
          metadata: event.metadata,
          accountId: event.accountId,
        },
        error: errorReason,
        failedAt: new Date().toISOString(),
      };

      try {
        await this.webhookDlq.add(
          WebhookJobActions.DEAD_LETTER_EVENT,
          dlqPayload,
        );
      } catch (err) {
        this.logger.error(
          `Failed to add event to DLQ queue: ${(err as Error).message}`,
        );
      }
    }
  }

  /**
   * Returns operational metrics
   */
  getMetrics() {
    return this.metrics.getMetrics();
  }

  /**
   * Returns health status
   */
  getHealth() {
    const metrics = this.metrics.getMetrics();
    return {
      status: 'healthy',
      module: 'webhooks',
      timestamp: new Date().toISOString(),
      supportedProviders: Array.from(this.handlers.keys()),
      metrics: {
        totalReceived: metrics.totals.received,
        totalProcessed: metrics.totals.processed,
        totalFailed: metrics.totals.failed,
        totalDeadLettered: metrics.totals.deadLettered,
      },
    };
  }
}
