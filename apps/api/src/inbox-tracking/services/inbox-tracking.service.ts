import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { prisma } from '@repo/database';
import { TRACKING_QUEUE_NAME, TrackingJobActions } from '@repo/queue';
import { TrackingTokenGenerator } from '@repo/email';

@Injectable()
export class InboxTrackingService {
  private readonly logger = new Logger(InboxTrackingService.name);
  private readonly tokenGenerator = new TrackingTokenGenerator();

  // Minimal in-memory LRU cache or set for deduplication if Redis is not available directly,
  // but we can use BullMQ/Redis for queuing. For MVP, we will use a simple Set for rapid deduplication
  // if we can't inject a Redis client easily. Better: we use Prisma lookup to prevent immediate duplicates
  // or use a Redis client from BullMQ's connection.
  private readonly recentRequests = new Set<string>();

  constructor(
    @InjectQueue(TRACKING_QUEUE_NAME) private readonly trackingQueue: Queue,
  ) {
    // Periodically clear the deduplication cache
    setInterval(() => this.recentRequests.clear(), 5000);
  }

  /**
   * Processes an OPEN event request.
   */
  async processOpen(tokenString: string, metadata: any): Promise<void> {
    const dedupKey = `open:${tokenString}:${metadata.ip}`;
    if (this.recentRequests.has(dedupKey)) {
      return; // Deduped
    }
    this.recentRequests.add(dedupKey);

    try {
      if (!this.tokenGenerator.verifyOpaqueToken(tokenString)) {
        this.logger.warn(`Invalid open token signature: ${tokenString}`);
        return;
      }

      const [tokenId] = tokenString.split('.');

      // Fast queue dispatch
      await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
        accountId: 'unknown-yet', // Will be resolved by worker
        events: [
          {
            token: tokenId,
            type: 'OPENED',
            contactId: '', // Resolved by worker
            metadata,
            occurredAt: new Date().toISOString(),
          },
        ],
      });
    } catch (error) {
      this.logger.error(`Error processing open: ${error}`);
    }
  }

  /**
   * Processes a CLICK event request and returns the target URL.
   */
  async processClick(
    tokenString: string,
    metadata: any,
  ): Promise<string | null> {
    const dedupKey = `click:${tokenString}:${metadata.ip}`;
    const isDuplicate = this.recentRequests.has(dedupKey);
    this.recentRequests.add(dedupKey);

    try {
      if (!this.tokenGenerator.verifyOpaqueToken(tokenString)) {
        this.logger.warn(`Invalid click token signature: ${tokenString}`);
        return null; // Token signature invalid
      }

      const [tokenId] = tokenString.split('.');

      // For clicks, we MUST resolve the token to get the targetUrl.
      // In a high-scale env, this should hit Redis first.
      const tokenRecord = await prisma.trackingToken.findUnique({
        where: { token: tokenId },
      });

      if (
        !tokenRecord ||
        tokenRecord.type !== 'CLICK' ||
        !tokenRecord.targetUrl
      ) {
        return null;
      }

      if (!isDuplicate) {
        // Enqueue event asynchronously
        await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
          accountId: tokenRecord.accountId,
          events: [
            {
              token: tokenId,
              type: 'CLICKED',
              contactId: tokenRecord.contactId,
              campaignId: tokenRecord.campaignId,
              campaignRecipientId: tokenRecord.campaignRecipientId,
              senderIdentityId: tokenRecord.senderIdentityId,
              providerId: tokenRecord.providerId,
              targetUrl: tokenRecord.targetUrl,
              metadata,
              occurredAt: new Date().toISOString(),
            },
          ],
        });
      }

      return tokenRecord.targetUrl;
    } catch (error) {
      this.logger.error(`Error processing click: ${error}`);
      return null;
    }
  }
}
