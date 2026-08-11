import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  OUTBOUND_WEBHOOK_QUEUE_NAME,
  OutboundWebhookJobActions,
  OutboundWebhookPayload,
} from '@repo/queue';

@Injectable()
export class OutboundWebhookDispatcherService {
  private readonly logger = new Logger(OutboundWebhookDispatcherService.name);

  constructor(
    @InjectQueue(OUTBOUND_WEBHOOK_QUEUE_NAME)
    private readonly webhookQueue: Queue,
  ) {}

  /**
   * Dispatches an outbound webhook event directly to a specific endpoint.
   * This is used for the "Send Test Webhook" functionality to guarantee
   * the test event travels through the exact same pipeline as production events.
   */
  async dispatchToEndpoint(
    accountId: string,
    endpointId: string,
    eventType: string,
    eventId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    this.logger.log(
      `Dispatching test event ${eventType} for account ${accountId} to endpoint ${endpointId} (Event ID: ${eventId})`,
    );

    const jobId = `${eventId}-${endpointId}`;

    await this.webhookQueue.add(
      OutboundWebhookJobActions.SEND_WEBHOOK,
      {
        endpointId,
        eventId,
        eventType,
        payload,
        accountId, // Explicitly verified by the worker
      } as OutboundWebhookPayload & { accountId: string },
      {
        jobId,
      },
    );
  }
}
