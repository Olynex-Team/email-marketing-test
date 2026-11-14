import { Injectable } from '@nestjs/common';
import { prisma } from '@repo/database';

export interface TransactionalAnalyticsDto {
  sent: number;
  delivered: number;
  bounced: number;
  complained: number;
  opened: number;
  deliveryRate: number;
  bounceRate: number;
  complaintRate: number;
  openRate: number;
}

@Injectable()
export class AnalyticsService {
  /**
   * Computes the aggregated transactional email metrics for a given account.
   */
  async getTransactionalMetrics(
    accountId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<TransactionalAnalyticsDto> {
    // 1. Sent emails (Count unique TransactionalEmail records)
    const sentCount = await prisma.transactionalEmail.count({
      where: {
        accountId,
        createdAt: { gte: startDate, lte: endDate },
        status: { in: ['SENT', 'QUEUED'] }, // Based on acceptance
      },
    });

    // 2. We must accurately count unique delivery events per transactional email
    // by deduplicating TrackingEvents based on providerMessageId or transactionalEmailId.
    // TrackingEvent has 'providerMessageId' and 'type'.
    // We group by providerMessageId for each distinct type.
    const trackingStats = await prisma.trackingEvent.groupBy({
      by: ['type'],
      where: {
        accountId,
        source: { in: ['WEBHOOK', 'WORKER'] },
        occurredAt: { gte: startDate, lte: endDate },
        // We ensure we only count events that have a providerMessageId, 
        // to prevent inflating from anonymous webhooks
        providerMessageId: { not: null },
      },
      _count: {
        providerMessageId: true, // Wait, groupBy _count doesn't deduplicate by default in Prisma.
      },
    });

    // To properly deduplicate, we need to count DISTINCT providerMessageIds per event type.
    // Prisma's groupBy doesn't support COUNT DISTINCT cleanly in all engines, so raw SQL is safer:
    const rawCounts: any[] = await prisma.$queryRaw`
      SELECT type, COUNT(DISTINCT "providerMessageId") as count
      FROM "TrackingEvent"
      WHERE "accountId" = ${accountId}
        AND "campaignId" IS NULL
        AND "occurredAt" >= ${startDate}
        AND "occurredAt" <= ${endDate}
        AND "providerMessageId" IS NOT NULL
      GROUP BY type
    `;

    let delivered = 0;
    let bounced = 0;
    let complained = 0;
    let opened = 0;

    for (const row of rawCounts) {
      const type = row.type;
      const count = Number(row.count);

      if (type === 'DELIVERED') delivered += count;
      if (type === 'BOUNCED' || type === 'HARD_BOUNCE' || type === 'SOFT_BOUNCE') bounced += count;
      if (type === 'COMPLAINED' || type === 'SPAM') complained += count;
      if (type === 'OPENED') opened += count;
    }

    // 3. Compute Rates
    const deliveryRate = sentCount > 0 ? (delivered / sentCount) * 100 : 0;
    const bounceRate = sentCount > 0 ? (bounced / sentCount) * 100 : 0;
    const complaintRate = sentCount > 0 ? (complained / sentCount) * 100 : 0;
    const openRate = delivered > 0 ? (opened / delivered) * 100 : 0;

    return {
      sent: sentCount,
      delivered,
      bounced,
      complained,
      opened,
      deliveryRate: Number(deliveryRate.toFixed(2)),
      bounceRate: Number(bounceRate.toFixed(2)),
      complaintRate: Number(complaintRate.toFixed(2)),
      openRate: Number(openRate.toFixed(2)),
    };
  }
}
