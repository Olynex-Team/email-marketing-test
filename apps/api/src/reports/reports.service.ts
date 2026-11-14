import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma, Prisma, CampaignStatus, DeliveryStatus } from '@repo/database';
import type {
  QueryDashboardReportsDto,
  QueryCampaignReportsDto,
  QueryRecipientActivityDto,
  QueryDeliveryStatsDto,
  ExportReportDto,
  DashboardOverviewResponse,
  CampaignReportsListResponse,
  CampaignReportDetailResponse,
  RecipientActivityResponse,
  RecipientTimelineResponse,
  DeliveryStatsResponse,
  LiveCampaignProgressResponse,
  LinkAnalyticsResponse,
  CampaignReportSummary,
  DashboardMetrics,
  TimeSeriesPoint,
} from './dto/reports.dto';

@Injectable()
export class ReportsService {
  /**
   * Helper to parse date range presets into Date bounds
   */
  private resolveDateFilter(
    preset?: string,
    startDateStr?: string,
    endDateStr?: string,
  ): { gte?: Date; lte?: Date } | undefined {
    if (startDateStr || endDateStr) {
      return {
        ...(startDateStr ? { gte: new Date(startDateStr) } : {}),
        ...(endDateStr ? { lte: new Date(endDateStr) } : {}),
      };
    }

    if (!preset || preset === 'all') {
      return undefined;
    }

    const now = new Date();
    const gte = new Date();

    switch (preset) {
      case 'today':
        gte.setHours(0, 0, 0, 0);
        break;
      case '7d':
        gte.setDate(now.getDate() - 7);
        break;
      case '30d':
        gte.setDate(now.getDate() - 30);
        break;
      case '90d':
        gte.setDate(now.getDate() - 90);
        break;
      case '12m':
        gte.setFullYear(now.getFullYear() - 1);
        break;
      default:
        gte.setDate(now.getDate() - 30);
    }

    return { gte, lte: now };
  }

  /**
   * Safe percentage calculation rounded to 2 decimal places
   */
  private calculateRate(numerator: number, denominator: number): number {
    if (!denominator || denominator <= 0) return 0;
    return Number(((numerator / denominator) * 100).toFixed(2));
  }

  /**
   * Reports Dashboard Overview - Aggregates KPI cards, timeseries charts, and recent campaigns.
   */
  async getDashboardOverview(
    accountId: string,
    query: QueryDashboardReportsDto = {},
  ): Promise<DashboardOverviewResponse> {
    const dateFilter = this.resolveDateFilter(
      query.dateRange,
      query.startDate,
      query.endDate,
    );

    // 1. Filter conditions for campaigns & events
    const campaignWhere: Prisma.CampaignWhereInput = {
      accountId,
      deletedAt: null,
      ...(query.providerId ? { providerId: query.providerId } : {}),
      ...(query.senderIdentityId
        ? { senderIdentityId: query.senderIdentityId }
        : {}),
      ...(dateFilter ? { sentAt: dateFilter } : {}),
    };

    const trackingWhere: Prisma.TrackingEventWhereInput = {
      accountId,
      ...(query.providerId ? { providerId: query.providerId } : {}),
      ...(query.senderIdentityId
        ? { senderIdentityId: query.senderIdentityId }
        : {}),
      ...(dateFilter ? { occurredAt: dateFilter } : {}),
      ...(query.formId
        ? { metadata: { path: ['formId'], equals: query.formId } }
        : {}),
    };

    // 2. Query campaign totals and recipient delivery statuses
    const [
      totalCampaignsSent,
      recipientStatusGroups,
      trackingTypeGroups,
      recentCampaignsRaw,
      trackingEventsForTimeseries,
    ] = await Promise.all([
      // Total campaigns sent or sending
      prisma.campaign.count({
        where: {
          ...campaignWhere,
          status: { in: ['COMPLETED', 'SENDING', 'QUEUED'] },
        },
      }),

      // Recipient delivery status breakdown
      prisma.campaignRecipient.groupBy({
        by: ['deliveryStatus'],
        where: {
          accountId,
          campaign: campaignWhere,
        },
        _count: { id: true },
      }),

      // Event tracking breakdown
      prisma.trackingEvent.groupBy({
        by: ['type'],
        where: trackingWhere,
        _count: { id: true },
      }),

      // 5 most recent campaigns with recipient counts
      prisma.campaign.findMany({
        where: {
          accountId,
          deletedAt: null,
          status: {
            in: [
              'COMPLETED',
              'SENDING',
              'QUEUED',
              'DRAFT',
              'SCHEDULED',
              'FAILED',
            ],
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          _count: {
            select: {
              recipients: true,
            },
          },
        },
      }),

      // Raw tracking events for timeseries histogram (capped at 5000 for safety)
      prisma.trackingEvent.findMany({
        where: trackingWhere,
        select: {
          type: true,
          occurredAt: true,
        },
        orderBy: { occurredAt: 'asc' },
        take: 5000,
      }),
    ]);

    // 3. Extract counts from recipient status groups
    let deliveredFromRecipients = 0;
    let failedFromRecipients = 0;
    let queuedFromRecipients = 0;
    let pendingFromRecipients = 0;

    for (const group of recipientStatusGroups) {
      if (group.deliveryStatus === 'SENT' || group.deliveryStatus === 'DELIVERED')
        deliveredFromRecipients += group._count.id;
      if (group.deliveryStatus === 'FAILED')
        failedFromRecipients += group._count.id;
      if (group.deliveryStatus === 'QUEUED')
        queuedFromRecipients += group._count.id;
      if (group.deliveryStatus === 'PENDING')
        pendingFromRecipients += group._count.id;
    }

    const totalRecipients =
      deliveredFromRecipients +
      failedFromRecipients +
      queuedFromRecipients +
      pendingFromRecipients;

    // 4. Extract counts from tracking events
    const trackingCounts: Record<string, number> = {};
    for (const group of trackingTypeGroups) {
      trackingCounts[group.type] = group._count.id;
    }

    const deliveredCount =
      trackingCounts['DELIVERED'] ?? deliveredFromRecipients;
    const failedCount = trackingCounts['FAILED'] ?? failedFromRecipients;
    const bouncedCount =
      (trackingCounts['BOUNCED'] || 0) +
      (trackingCounts['HARD_BOUNCE'] || 0) +
      (trackingCounts['SOFT_BOUNCE'] || 0);
    const complainedCount =
      (trackingCounts['COMPLAINED'] || 0) + (trackingCounts['SPAM'] || 0);
    const unsubscribedCount = trackingCounts['UNSUBSCRIBED'] || 0;
    const openedCount = trackingCounts['OPENED'] || 0;
    const clickedCount = trackingCounts['CLICKED'] || 0;

    // 5. Calculate Metrics & Rates
    const metrics: DashboardMetrics = {
      totalCampaignsSent,
      totalRecipients,
      deliveredCount,
      failedCount,
      bouncedCount,
      complainedCount,
      unsubscribedCount,
      openedCount,
      clickedCount,
      deliveryRate: this.calculateRate(deliveredCount, totalRecipients),
      openRate: this.calculateRate(openedCount, deliveredCount),
      clickRate: this.calculateRate(clickedCount, deliveredCount),
      bounceRate: this.calculateRate(bouncedCount, totalRecipients),
      complaintRate: this.calculateRate(complainedCount, deliveredCount),
      unsubscribeRate: this.calculateRate(unsubscribedCount, deliveredCount),
    };

    // 6. Aggregate Timeseries Data (daily buckets)
    const timeseriesMap = new Map<string, TimeSeriesPoint>();

    for (const event of trackingEventsForTimeseries) {
      const dateKey = event.occurredAt.toISOString().split('T')[0] ?? '';
      if (!timeseriesMap.has(dateKey)) {
        timeseriesMap.set(dateKey, {
          date: dateKey,
          deliveries: 0,
          failures: 0,
          opens: 0,
          clicks: 0,
          bounces: 0,
        });
      }

      const point = timeseriesMap.get(dateKey)!;
      if (event.type === 'DELIVERED') point.deliveries++;
      else if (event.type === 'FAILED') point.failures++;
      else if (event.type === 'OPENED') point.opens++;
      else if (event.type === 'CLICKED') point.clicks++;
      else if (['BOUNCED', 'HARD_BOUNCE', 'SOFT_BOUNCE'].includes(event.type))
        point.bounces++;
    }

    const timeseries = Array.from(timeseriesMap.values());

    // 7. Map Recent Campaigns with individual delivery stats
    const recentCampaignIds = recentCampaignsRaw.map((c) => c.id);
    const recentCampaignRecipients =
      recentCampaignIds.length > 0
        ? await prisma.campaignRecipient.groupBy({
            by: ['campaignId', 'deliveryStatus'],
            where: {
              campaignId: { in: recentCampaignIds },
            },
            _count: { id: true },
          })
        : [];

    const recentCampaignStats = new Map<
      string,
      { sent: number; failed: number }
    >();
    for (const stat of recentCampaignRecipients) {
      if (!recentCampaignStats.has(stat.campaignId)) {
        recentCampaignStats.set(stat.campaignId, { sent: 0, failed: 0 });
      }
      const item = recentCampaignStats.get(stat.campaignId)!;
      if (stat.deliveryStatus === 'SENT' || stat.deliveryStatus === 'DELIVERED') item.sent += stat._count.id;
      if (stat.deliveryStatus === 'FAILED') item.failed += stat._count.id;
    }

    const recentCampaigns = recentCampaignsRaw.map((c) => {
      const stats = recentCampaignStats.get(c.id) || { sent: 0, failed: 0 };
      const totalRecipientsCount = c._count.recipients;
      return {
        id: c.id,
        name: c.name,
        status: c.status,
        totalRecipients: totalRecipientsCount,
        deliveredCount: stats.sent,
        failedCount: stats.failed,
        deliveryRate: this.calculateRate(stats.sent, totalRecipientsCount),
        sentAt: c.sentAt ? c.sentAt.toISOString() : null,
      };
    });

    return {
      metrics,
      timeseries,
      recentCampaigns,
    };
  }

  /**
   * List all campaign reports with aggregated delivery metrics and pagination
   */
  async getCampaignsReport(
    accountId: string,
    query: QueryCampaignReportsDto = {},
  ): Promise<CampaignReportsListResponse> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const dateFilter = this.resolveDateFilter(
      query.dateRange,
      query.startDate,
      query.endDate,
    );

    const where: Prisma.CampaignWhereInput = {
      accountId,
      deletedAt: null,
      ...(query.status ? { status: query.status as CampaignStatus } : {}),
      ...(query.providerId
        ? { senderIdentity: { providerId: query.providerId } }
        : {}),
      ...(query.senderIdentityId
        ? { senderIdentityId: query.senderIdentityId }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(dateFilter ? { sentAt: dateFilter } : {}),
    };

    const orderBy: Prisma.CampaignOrderByWithRelationInput =
      query.sortBy === 'name'
        ? { name: query.sortOrder || 'asc' }
        : query.sortBy === 'sentAt'
          ? { sentAt: query.sortOrder || 'desc' }
          : { createdAt: query.sortOrder || 'desc' };

    const [total, campaigns] = await Promise.all([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          senderIdentity: {
            select: {
              id: true,
              name: true,
              email: true,
              provider: {
                select: { id: true, name: true, type: true },
              },
            },
          },
          _count: {
            select: {
              recipients: true,
            },
          },
        },
      }),
    ]);

    const campaignIds = campaigns.map((c) => c.id);

    // Group recipient delivery statuses for these campaigns
    const recipientGroups =
      campaignIds.length > 0
        ? await prisma.campaignRecipient.groupBy({
            by: ['campaignId', 'deliveryStatus'],
            where: { campaignId: { in: campaignIds } },
            _count: { id: true },
          })
        : [];

    // Group tracking events for these campaigns
    const trackingGroups =
      campaignIds.length > 0
        ? await prisma.trackingEvent.groupBy({
            by: ['campaignId', 'type'],
            where: { campaignId: { in: campaignIds } },
            _count: { id: true },
          })
        : [];

    // Build lookup maps
    const recipientMap = new Map<string, Record<string, number>>();
    for (const item of recipientGroups) {
      if (!item.campaignId) continue;
      if (!recipientMap.has(item.campaignId)) {
        recipientMap.set(item.campaignId, {});
      }
      recipientMap.get(item.campaignId)![item.deliveryStatus] = item._count.id;
    }

    const trackingMap = new Map<string, Record<string, number>>();
    for (const item of trackingGroups) {
      if (!item.campaignId) continue;
      if (!trackingMap.has(item.campaignId)) {
        trackingMap.set(item.campaignId, {});
      }
      trackingMap.get(item.campaignId)![item.type] = item._count.id;
    }

    const items: CampaignReportSummary[] = campaigns.map((c) => {
      const rCounts = recipientMap.get(c.id) || {};
      const tCounts = trackingMap.get(c.id) || {};

      const totalRecipients = c._count.recipients;
      const deliveredCount =
        tCounts['DELIVERED'] ??
        (rCounts['DELIVERED'] || 0) + (rCounts['SENT'] || 0);
      const failedCount = tCounts['FAILED'] ?? (rCounts['FAILED'] || 0);
      const pendingCount = rCounts['PENDING'] || 0;
      const queuedCount = rCounts['QUEUED'] || 0;
      const openedCount = tCounts['OPENED'] || 0;
      const clickedCount = tCounts['CLICKED'] || 0;
      const bouncedCount =
        (tCounts['BOUNCED'] || 0) +
        (tCounts['HARD_BOUNCE'] || 0) +
        (tCounts['SOFT_BOUNCE'] || 0);
      const complainedCount =
        (tCounts['COMPLAINED'] || 0) + (tCounts['SPAM'] || 0);
      const unsubscribedCount = tCounts['UNSUBSCRIBED'] || 0;

      return {
        id: c.id,
        name: c.name,
        subject: c.subject || '',
        status: c.status,
        totalRecipients,
        deliveredCount,
        failedCount,
        pendingCount,
        queuedCount,
        openedCount,
        clickedCount,
        bouncedCount,
        complainedCount,
        unsubscribedCount,
        deliveryRate: this.calculateRate(deliveredCount, totalRecipients),
        openRate: this.calculateRate(openedCount, deliveredCount),
        clickRate: this.calculateRate(clickedCount, deliveredCount),
        bounceRate: this.calculateRate(bouncedCount, totalRecipients),
        complaintRate: this.calculateRate(complainedCount, deliveredCount),
        unsubscribeRate: this.calculateRate(unsubscribedCount, deliveredCount),
        sentAt: c.sentAt ? c.sentAt.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
        senderIdentity: c.senderIdentity
          ? {
              id: c.senderIdentity.id,
              name: c.senderIdentity.name,
              email: c.senderIdentity.email,
            }
          : null,
        provider: c.senderIdentity?.provider || null,
      };
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Single Campaign Detailed Analytics Report
   */
  async getCampaignReport(
    accountId: string,
    campaignId: string,
  ): Promise<CampaignReportDetailResponse> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
      include: {
        senderIdentity: {
          select: {
            id: true,
            name: true,
            email: true,
            provider: {
              select: { id: true, name: true, type: true },
            },
          },
        },
        _count: {
          select: {
            recipients: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const [recipientGroups, trackingGroups, trackingEvents] = await Promise.all(
      [
        prisma.campaignRecipient.groupBy({
          by: ['deliveryStatus'],
          where: { campaignId },
          _count: { id: true },
        }),
        prisma.trackingEvent.groupBy({
          by: ['type'],
          where: { campaignId },
          _count: { id: true },
        }),
        prisma.trackingEvent.findMany({
          where: { campaignId },
          select: { type: true, occurredAt: true },
          orderBy: { occurredAt: 'asc' },
          take: 3000,
        }),
      ],
    );

    const rCounts: Record<string, number> = {};
    for (const g of recipientGroups) {
      rCounts[g.deliveryStatus] = g._count.id;
    }

    const tCounts: Record<string, number> = {};
    for (const g of trackingGroups) {
      tCounts[g.type] = g._count.id;
    }

    const totalRecipients = campaign._count.recipients;
    const deliveredCount =
      tCounts['DELIVERED'] ??
      (rCounts['DELIVERED'] || 0) + (rCounts['SENT'] || 0);
    const failedCount = tCounts['FAILED'] ?? (rCounts['FAILED'] || 0);
    const pendingCount = rCounts['PENDING'] || 0;
    const queuedCount = rCounts['QUEUED'] || 0;
    const openedCount = tCounts['OPENED'] || 0;
    const clickedCount = tCounts['CLICKED'] || 0;
    const bouncedCount =
      (tCounts['BOUNCED'] || 0) +
      (tCounts['HARD_BOUNCE'] || 0) +
      (tCounts['SOFT_BOUNCE'] || 0);
    const complainedCount =
      (tCounts['COMPLAINED'] || 0) + (tCounts['SPAM'] || 0);
    const unsubscribedCount = tCounts['UNSUBSCRIBED'] || 0;

    const summary: CampaignReportSummary = {
      id: campaign.id,
      name: campaign.name,
      subject: campaign.subject || '',
      status: campaign.status,
      totalRecipients,
      deliveredCount,
      failedCount,
      pendingCount,
      queuedCount,
      openedCount,
      clickedCount,
      bouncedCount,
      complainedCount,
      unsubscribedCount,
      deliveryRate: this.calculateRate(deliveredCount, totalRecipients),
      openRate: this.calculateRate(openedCount, deliveredCount),
      clickRate: this.calculateRate(clickedCount, deliveredCount),
      bounceRate: this.calculateRate(bouncedCount, totalRecipients),
      complaintRate: this.calculateRate(complainedCount, deliveredCount),
      unsubscribeRate: this.calculateRate(unsubscribedCount, deliveredCount),
      sentAt: campaign.sentAt ? campaign.sentAt.toISOString() : null,
      createdAt: campaign.createdAt.toISOString(),
      senderIdentity: campaign.senderIdentity
        ? {
            id: campaign.senderIdentity.id,
            name: campaign.senderIdentity.name,
            email: campaign.senderIdentity.email,
          }
        : null,
      provider: campaign.senderIdentity?.provider || null,
    };

    // Aggregate Timeseries
    const timeseriesMap = new Map<string, TimeSeriesPoint>();
    for (const event of trackingEvents) {
      const dateKey = event.occurredAt.toISOString().split('T')[0] ?? '';
      if (!timeseriesMap.has(dateKey)) {
        timeseriesMap.set(dateKey, {
          date: dateKey,
          deliveries: 0,
          failures: 0,
          opens: 0,
          clicks: 0,
          bounces: 0,
        });
      }

      const point = timeseriesMap.get(dateKey)!;
      if (event.type === 'DELIVERED') point.deliveries++;
      else if (event.type === 'FAILED') point.failures++;
      else if (event.type === 'OPENED') point.opens++;
      else if (event.type === 'CLICKED') point.clicks++;
      else if (['BOUNCED', 'HARD_BOUNCE', 'SOFT_BOUNCE'].includes(event.type))
        point.bounces++;
    }

    return {
      campaign: summary,
      timeseries: Array.from(timeseriesMap.values()),
      statusBreakdown: {
        delivered: deliveredCount,
        failed: failedCount,
        queued: queuedCount,
        pending: pendingCount,
      },
    };
  }

  /**
   * Recipient Activity List for a Campaign with search, filters, and pagination
   */
  async getCampaignRecipientsActivity(
    accountId: string,
    campaignId: string,
    query: QueryRecipientActivityDto = {},
  ): Promise<RecipientActivityResponse> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
      select: { id: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.CampaignRecipientWhereInput = {
      campaignId,
      accountId,
      ...(query.deliveryStatus
        ? { deliveryStatus: query.deliveryStatus as DeliveryStatus }
        : {}),
      ...(query.search
        ? {
            contact: {
              OR: [
                { email: { contains: query.search, mode: 'insensitive' } },
                { firstName: { contains: query.search, mode: 'insensitive' } },
                { lastName: { contains: query.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [total, recipients] = await Promise.all([
      prisma.campaignRecipient.count({ where }),
      prisma.campaignRecipient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          contact: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: {
              trackingEvents: true,
            },
          },
        },
      }),
    ]);

    const items = recipients.map((r) => {
      const name =
        [r.contact.firstName, r.contact.lastName].filter(Boolean).join(' ') ||
        null;
      return {
        id: r.id,
        campaignId: r.campaignId,
        contactId: r.contactId,
        email: r.contact.email,
        name,
        deliveryStatus: r.deliveryStatus,
        failureReason: r.failureReason,
        sentAt: r.sentAt ? r.sentAt.toISOString() : null,
        failedAt: r.failedAt ? r.failedAt.toISOString() : null,
        queuedAt: r.queuedAt ? r.queuedAt.toISOString() : null,
        lastEventAt: r.sentAt
          ? r.sentAt.toISOString()
          : r.failedAt
            ? r.failedAt.toISOString()
            : null,
        eventsCount: r._count.trackingEvents,
      };
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Recipient Timeline for deep inspection of individual delivery journey
   */
  async getRecipientTimeline(
    accountId: string,
    campaignId: string,
    recipientId: string,
  ): Promise<RecipientTimelineResponse> {
    const recipient = await prisma.campaignRecipient.findFirst({
      where: { id: recipientId, campaignId, accountId },
      include: {
        contact: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    if (!recipient) {
      throw new NotFoundException('Campaign recipient not found');
    }

    const events = await prisma.trackingEvent.findMany({
      where: {
        campaignRecipientId: recipientId,
        accountId,
      },
      orderBy: { occurredAt: 'asc' },
    });

    const name =
      [recipient.contact.firstName, recipient.contact.lastName]
        .filter(Boolean)
        .join(' ') || null;

    return {
      recipient: {
        id: recipient.id,
        email: recipient.contact.email,
        name,
        deliveryStatus: recipient.deliveryStatus,
        failureReason: recipient.failureReason,
        sentAt: recipient.sentAt ? recipient.sentAt.toISOString() : null,
        failedAt: recipient.failedAt ? recipient.failedAt.toISOString() : null,
      },
      events: events.map((e) => ({
        id: e.id,
        type: e.type,
        source: e.source,
        providerMessageId: e.providerMessageId,
        metadata: e.metadata as Record<string, unknown> | null,
        occurredAt: e.occurredAt.toISOString(),
      })),
    };
  }

  /**
   * Live Campaign Progress Polling (ultra-lightweight)
   */
  async getLiveProgress(
    accountId: string,
    campaignId: string,
  ): Promise<LiveCampaignProgressResponse> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
      select: {
        id: true,
        status: true,
        sentAt: true,
        _count: {
          select: { recipients: true },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const statusGroups = await prisma.campaignRecipient.groupBy({
      by: ['deliveryStatus'],
      where: { campaignId, accountId },
      _count: { id: true },
    });

    let deliveredCount = 0;
    let failedCount = 0;
    let queuedCount = 0;
    let pendingCount = 0;

    for (const g of statusGroups) {
      if (g.deliveryStatus === 'SENT' || g.deliveryStatus === 'DELIVERED')
        deliveredCount += g._count.id;
      if (g.deliveryStatus === 'FAILED') failedCount = g._count.id;
      if (g.deliveryStatus === 'QUEUED') queuedCount = g._count.id;
      if (g.deliveryStatus === 'PENDING') pendingCount = g._count.id;
    }

    const totalRecipients = campaign._count.recipients;
    const processedCount = deliveredCount + failedCount;
    const progressPercentage = this.calculateRate(
      processedCount,
      totalRecipients,
    );
    const isComplete =
      campaign.status === 'COMPLETED' ||
      campaign.status === 'FAILED' ||
      campaign.status === 'CANCELLED' ||
      (totalRecipients > 0 && processedCount >= totalRecipients);

    return {
      campaignId,
      status: campaign.status,
      totalRecipients,
      processedCount,
      deliveredCount,
      failedCount,
      queuedCount,
      pendingCount,
      progressPercentage,
      isComplete,
      sentAt: campaign.sentAt ? campaign.sentAt.toISOString() : null,
    };
  }

  /**
   * Link Analytics for a campaign
   */
  async getLinkAnalytics(
    accountId: string,
    campaignId: string,
  ): Promise<LinkAnalyticsResponse> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
      select: { id: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const clickEvents = await prisma.trackingEvent.findMany({
      where: {
        campaignId,
        accountId,
        type: 'CLICKED',
      },
      select: {
        contactId: true,
        metadata: true,
      },
    });

    const urlMap = new Map<
      string,
      { total: number; uniqueContacts: Set<string> }
    >();
    let totalClicks = 0;

    for (const ev of clickEvents) {
      const meta = ev.metadata as Record<string, any> | null;
      const url = meta?.url || 'Unknown URL';
      totalClicks++;

      if (!urlMap.has(url)) {
        urlMap.set(url, { total: 0, uniqueContacts: new Set() });
      }
      const data = urlMap.get(url)!;
      data.total++;
      if (ev.contactId) {
        data.uniqueContacts.add(ev.contactId);
      }
    }

    const items = Array.from(urlMap.entries()).map(([url, data]) => ({
      url,
      totalClicks: data.total,
      uniqueClicks: data.uniqueContacts.size,
      clickThroughRate: this.calculateRate(
        data.uniqueContacts.size,
        clickEvents.length || 1,
      ),
    }));

    return {
      items,
      totalClicks,
      uniqueClicks: new Set(clickEvents.map((c) => c.contactId).filter(Boolean))
        .size,
    };
  }

  /**
   * Multi-dimensional Delivery Statistics
   */
  async getDeliveryStatistics(
    accountId: string,
    query: QueryDeliveryStatsDto = {},
  ): Promise<DeliveryStatsResponse> {
    const dateFilter = this.resolveDateFilter(
      undefined,
      query.startDate,
      query.endDate,
    );

    const trackingWhere: Prisma.TrackingEventWhereInput = {
      accountId,
      ...(dateFilter ? { occurredAt: dateFilter } : {}),
    };

    const statusBreakdown = await prisma.trackingEvent.groupBy({
      by: ['type'],
      where: trackingWhere,
      _count: { id: true },
    });

    return {
      breakdown: statusBreakdown.map((s) => ({
        type: s.type,
        count: s._count.id,
      })),
    };
  }

  /**
   * Export Campaign Recipient Delivery Report to CSV string
   */
  async exportCampaignReport(
    accountId: string,
    campaignId: string,
    dto: ExportReportDto = {},
  ): Promise<{ filename: string; contentType: string; content: string }> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
      select: { id: true, name: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const where: Prisma.CampaignRecipientWhereInput = {
      campaignId,
      accountId,
      ...(dto.status ? { deliveryStatus: dto.status as DeliveryStatus } : {}),
      ...(dto.search
        ? {
            contact: {
              OR: [
                { email: { contains: dto.search, mode: 'insensitive' } },
                { firstName: { contains: dto.search, mode: 'insensitive' } },
                { lastName: { contains: dto.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const recipients = await prisma.campaignRecipient.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        contact: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      take: 10000,
    });

    const escapeCsv = (str: string | null | undefined): string => {
      if (!str) return '""';
      const clean = String(str).replace(/"/g, '""');
      return `"${clean}"`;
    };

    const headers = [
      'Recipient Email',
      'First Name',
      'Last Name',
      'Delivery Status',
      'Failure Reason',
      'Sent At',
      'Failed At',
      'Queued At',
    ].map((h) => escapeCsv(h));

    const rows = recipients.map((r) => [
      escapeCsv(r.contact.email),
      escapeCsv(r.contact.firstName),
      escapeCsv(r.contact.lastName),
      escapeCsv(r.deliveryStatus),
      escapeCsv(r.failureReason),
      escapeCsv(r.sentAt ? r.sentAt.toISOString() : ''),
      escapeCsv(r.failedAt ? r.failedAt.toISOString() : ''),
      escapeCsv(r.queuedAt ? r.queuedAt.toISOString() : ''),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');
    const safeCampaignName = campaign.name.replace(/[^a-zA-Z0-9-_]/g, '_');
    const filename = `campaign_report_${safeCampaignName}_${Date.now()}.csv`;

    return {
      filename,
      contentType: 'text/csv',
      content: csvContent,
    };
  }

  /**
   * Form Analytics - Read-only aggregation of form tracking events
   */
  async getFormAnalytics(accountId: string, formId: string) {
    const events = await prisma.trackingEvent.groupBy({
      by: ['type'],
      where: {
        accountId,
        metadata: { path: ['formId'], equals: formId },
      },
      _count: { id: true },
    });

    const metrics = {
      views: 0,
      submissions: 0,
      reactivations: 0,
      updates: 0,
    };

    for (const event of events) {
      if (event.type === 'FORM_SUBMITTED')
        metrics.submissions = event._count.id;
      if (event.type === 'FORM_REACTIVATED')
        metrics.reactivations = event._count.id;
      if (event.type === 'FORM_UPDATED_CONTACT')
        metrics.updates = event._count.id;
      // If we track views in the future, it would go here
    }

    // Get timeseries data for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const timeseriesRaw = await prisma.trackingEvent.findMany({
      where: {
        accountId,
        metadata: { path: ['formId'], equals: formId },
        occurredAt: { gte: thirtyDaysAgo },
      },
      select: {
        type: true,
        occurredAt: true,
      },
    });

    const timeseriesMap = new Map<string, any>();

    for (const event of timeseriesRaw) {
      const dateKey = event.occurredAt.toISOString().split('T')[0]!;
      if (!timeseriesMap.has(dateKey)) {
        timeseriesMap.set(dateKey, {
          date: dateKey,
          submissions: 0,
          reactivations: 0,
          updates: 0,
        });
      }

      const point = timeseriesMap.get(dateKey)!;
      if (event.type === 'FORM_SUBMITTED') point.submissions++;
      if (event.type === 'FORM_REACTIVATED') point.reactivations++;
      if (event.type === 'FORM_UPDATED_CONTACT') point.updates++;
    }

    return {
      metrics,
      timeseries: Array.from(timeseriesMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    };
  }

  /**
   * Landing Page Analytics - Derived entirely from TrackingEvents
   */
  async getLandingPageAnalytics(accountId: string, landingPageId: string) {
    const events = await prisma.trackingEvent.groupBy({
      by: ['type'],
      where: {
        accountId,
        source: 'LANDING_PAGE',
        metadata: { path: ['landingPageId'], equals: landingPageId },
      },
      _count: { id: true },
    });

    const metrics = {
      views: 0,
      submissions: 0,
      conversionRate: 0,
    };

    for (const event of events) {
      if (event.type === 'LANDING_PAGE_VIEWED') metrics.views = event._count.id;
      if (event.type === 'LANDING_PAGE_SUBMITTED')
        metrics.submissions = event._count.id;
    }

    metrics.conversionRate = this.calculateRate(
      metrics.submissions,
      metrics.views,
    );

    // Get timeseries data for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const timeseriesRaw = await prisma.trackingEvent.findMany({
      where: {
        accountId,
        source: 'LANDING_PAGE',
        metadata: { path: ['landingPageId'], equals: landingPageId },
        occurredAt: { gte: thirtyDaysAgo },
      },
      select: {
        type: true,
        occurredAt: true,
      },
    });

    const timeseriesMap = new Map<string, any>();

    for (const event of timeseriesRaw) {
      const dateKey = event.occurredAt.toISOString().split('T')[0]!;
      if (!timeseriesMap.has(dateKey)) {
        timeseriesMap.set(dateKey, {
          date: dateKey,
          views: 0,
          submissions: 0,
        });
      }

      const point = timeseriesMap.get(dateKey)!;
      if (event.type === 'LANDING_PAGE_VIEWED') point.views++;
      if (event.type === 'LANDING_PAGE_SUBMITTED') point.submissions++;
    }

    return {
      metrics,
      timeseries: Array.from(timeseriesMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    };
  }
}
