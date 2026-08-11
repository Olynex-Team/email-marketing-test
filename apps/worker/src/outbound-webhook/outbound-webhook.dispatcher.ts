import { Injectable, Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { prisma } from "@repo/database";
import {
  OUTBOUND_WEBHOOK_QUEUE_NAME,
  OutboundWebhookJobActions,
  OutboundWebhookPayload,
} from "@repo/queue";

@Injectable()
export class OutboundWebhookDispatcherService {
  private readonly logger = new Logger(OutboundWebhookDispatcherService.name);

  constructor(
    @InjectQueue(OUTBOUND_WEBHOOK_QUEUE_NAME)
    private readonly webhookQueue: Queue,
  ) {}

  /**
   * Dispatches an outbound webhook event to all matching, enabled endpoints for a given account.
   */
  async dispatch(
    accountId: string,
    eventType: string,
    eventId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    this.logger.log(
      `Dispatching event ${eventType} for account ${accountId} (Event ID: ${eventId})`,
    );

    // Fetch endpoints subscribed to this event type
    // Security: strict accountId filtering prevents cross-account delivery
    const endpoints = await prisma.webhookEndpoint.findMany({
      where: {
        accountId,
        enabled: true,
        events: {
          has: eventType,
        },
      },
      select: {
        id: true,
      },
    });

    if (endpoints.length === 0) {
      this.logger.debug(
        `No active endpoints found for event ${eventType} on account ${accountId}`,
      );
      return;
    }

    for (const endpoint of endpoints) {
      // Create a deterministic job ID to prevent duplicate enqueueing
      const jobId = `${eventId}-${endpoint.id}`;

      // Enqueue the outbound webhook job
      // Security: Webhook secret is NEVER included in this payload.
      await this.webhookQueue.add(
        OutboundWebhookJobActions.SEND_WEBHOOK,
        {
          endpointId: endpoint.id,
          eventId,
          eventType,
          payload,
          accountId, // Used by the worker to strictly verify ownership
        } as OutboundWebhookPayload & { accountId: string },
        {
          jobId,
          // Standard BullMQ retry settings will be overridden or merged with the worker's processing settings
          // but we define basic settings here. The worker defines the exact retry logic per error code.
        },
      );
    }

    this.logger.log(`Dispatched ${eventType} to ${endpoints.length} endpoints`);
  }
}
