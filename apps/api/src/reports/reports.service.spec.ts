import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { prisma } from '@repo/database';

jest.mock('@repo/database', () => ({
  prisma: {
    campaign: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    campaignRecipient: {
      groupBy: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    trackingEvent: {
      groupBy: jest.fn(),
      findMany: jest.fn(),
    },
    contact: {
      count: jest.fn(),
    },
    list: {
      count: jest.fn(),
    },
  },
}));

describe('ReportsService', () => {
  let service: ReportsService;

  const mockAccountId = 'acc-123';
  const mockCampaignId = 'camp-456';
  const mockRecipientId = 'recip-789';

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportsService],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  describe('getDashboardOverview', () => {
    it('should aggregate dashboard overview metrics correctly', async () => {
      (prisma.campaign.count as jest.Mock).mockResolvedValue(5);
      (prisma.campaignRecipient.groupBy as jest.Mock)
        .mockResolvedValueOnce([
          { deliveryStatus: 'SENT', _count: { id: 80 } },
          { deliveryStatus: 'FAILED', _count: { id: 20 } },
        ])
        .mockResolvedValueOnce([]); // for recent campaigns

      (prisma.trackingEvent.groupBy as jest.Mock).mockResolvedValue([
        { type: 'DELIVERED', _count: { id: 80 } },
        { type: 'FAILED', _count: { id: 20 } },
        { type: 'OPENED', _count: { id: 40 } },
        { type: 'CLICKED', _count: { id: 10 } },
        { type: 'BOUNCED', _count: { id: 5 } },
        { type: 'COMPLAINED', _count: { id: 1 } },
        { type: 'UNSUBSCRIBED', _count: { id: 2 } },
      ]);

      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([
        {
          id: mockCampaignId,
          name: 'Welcome Series',
          status: 'COMPLETED',
          sentAt: new Date('2026-08-01T10:00:00Z'),
          createdAt: new Date('2026-08-01T09:00:00Z'),
          _count: { recipients: 100 },
        },
      ]);

      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        { type: 'DELIVERED', occurredAt: new Date('2026-08-01T10:05:00Z') },
        { type: 'OPENED', occurredAt: new Date('2026-08-01T10:15:00Z') },
      ]);

      const result = await service.getDashboardOverview(mockAccountId, {
        dateRange: '30d',
      });

      expect(result.metrics.totalCampaignsSent).toBe(5);
      expect(result.metrics.totalRecipients).toBe(100);
      expect(result.metrics.deliveredCount).toBe(80);
      expect(result.metrics.failedCount).toBe(20);
      expect(result.metrics.deliveryRate).toBe(80); // 80 / 100 * 100
      expect(result.metrics.openRate).toBe(50); // 40 / 80 * 100
      expect(result.metrics.clickRate).toBe(12.5); // 10 / 80 * 100
      expect(result.metrics.bounceRate).toBe(5); // 5 / 100 * 100
      expect(result.recentCampaigns).toHaveLength(1);
      expect(result.timeseries).toHaveLength(1);
    });

    it('should handle zero recipients without dividing by zero', async () => {
      (prisma.campaign.count as jest.Mock).mockResolvedValue(0);
      (prisma.campaignRecipient.groupBy as jest.Mock).mockResolvedValue([]);
      (prisma.trackingEvent.groupBy as jest.Mock).mockResolvedValue([]);
      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getDashboardOverview(mockAccountId, {});

      expect(result.metrics.totalCampaignsSent).toBe(0);
      expect(result.metrics.totalRecipients).toBe(0);
      expect(result.metrics.deliveryRate).toBe(0);
      expect(result.metrics.openRate).toBe(0);
      expect(result.metrics.clickRate).toBe(0);
    });
  });

  describe('getCampaignsReport', () => {
    it('should return paginated campaigns with computed rates', async () => {
      (prisma.campaign.count as jest.Mock).mockResolvedValue(1);
      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([
        {
          id: mockCampaignId,
          name: 'Flash Sale',
          subject: 'Special Offer',
          status: 'COMPLETED',
          sentAt: new Date('2026-08-02T12:00:00Z'),
          createdAt: new Date('2026-08-01T12:00:00Z'),
          senderIdentity: {
            id: 's-1',
            name: 'Sales',
            email: 'sales@example.com',
          },
          provider: { id: 'p-1', name: 'SES', type: 'AWS_SES' },
          _count: { recipients: 50 },
        },
      ]);

      (prisma.campaignRecipient.groupBy as jest.Mock).mockResolvedValue([
        {
          campaignId: mockCampaignId,
          deliveryStatus: 'SENT',
          _count: { id: 45 },
        },
        {
          campaignId: mockCampaignId,
          deliveryStatus: 'FAILED',
          _count: { id: 5 },
        },
      ]);

      (prisma.trackingEvent.groupBy as jest.Mock).mockResolvedValue([
        { campaignId: mockCampaignId, type: 'DELIVERED', _count: { id: 45 } },
        { campaignId: mockCampaignId, type: 'OPENED', _count: { id: 25 } },
      ]);

      const result = await service.getCampaignsReport(mockAccountId, {
        page: 1,
        limit: 10,
      });

      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]!.name).toBe('Flash Sale');
      expect(result.items[0]!.totalRecipients).toBe(50);
      expect(result.items[0]!.deliveredCount).toBe(45);
      expect(result.items[0]!.deliveryRate).toBe(90);
      expect(result.items[0]!.openRate).toBe(55.56);
    });
  });

  describe('getCampaignReport', () => {
    it('should return comprehensive single campaign analytics', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
        id: mockCampaignId,
        name: 'Launch Email',
        subject: 'We are live',
        status: 'COMPLETED',
        sentAt: new Date('2026-08-03T10:00:00Z'),
        createdAt: new Date('2026-08-02T10:00:00Z'),
        senderIdentity: null,
        provider: null,
        _count: { recipients: 10 },
      });

      (prisma.campaignRecipient.groupBy as jest.Mock).mockResolvedValue([
        { deliveryStatus: 'SENT', _count: { id: 9 } },
        { deliveryStatus: 'FAILED', _count: { id: 1 } },
      ]);

      (prisma.trackingEvent.groupBy as jest.Mock).mockResolvedValue([
        { type: 'DELIVERED', _count: { id: 9 } },
        { type: 'OPENED', _count: { id: 6 } },
      ]);

      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        { type: 'DELIVERED', occurredAt: new Date('2026-08-03T10:01:00Z') },
      ]);

      const result = await service.getCampaignReport(
        mockAccountId,
        mockCampaignId,
      );

      expect(result.campaign.id).toBe(mockCampaignId);
      expect(result.campaign.deliveredCount).toBe(9);
      expect(result.campaign.deliveryRate).toBe(90);
      expect(result.statusBreakdown.delivered).toBe(9);
      expect(result.statusBreakdown.failed).toBe(1);
    });

    it('should throw NotFoundException if campaign not found', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.getCampaignReport(mockAccountId, 'invalid-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getLiveProgress', () => {
    it('should return real-time delivery progress', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
        id: mockCampaignId,
        status: 'SENDING',
        sentAt: new Date(),
        _count: { recipients: 200 },
      });

      (prisma.campaignRecipient.groupBy as jest.Mock).mockResolvedValue([
        { deliveryStatus: 'SENT', _count: { id: 150 } },
        { deliveryStatus: 'FAILED', _count: { id: 10 } },
        { deliveryStatus: 'QUEUED', _count: { id: 40 } },
      ]);

      const result = await service.getLiveProgress(
        mockAccountId,
        mockCampaignId,
      );

      expect(result.campaignId).toBe(mockCampaignId);
      expect(result.status).toBe('SENDING');
      expect(result.totalRecipients).toBe(200);
      expect(result.processedCount).toBe(160);
      expect(result.progressPercentage).toBe(80);
      expect(result.isComplete).toBe(false);
    });
  });

  describe('getRecipientTimeline', () => {
    it('should return chronological tracking history for recipient', async () => {
      (prisma.campaignRecipient.findFirst as jest.Mock).mockResolvedValue({
        id: mockRecipientId,
        campaignId: mockCampaignId,
        deliveryStatus: 'SENT',
        sentAt: new Date('2026-08-04T10:00:00Z'),
        failedAt: null,
        contact: {
          id: 'c-1',
          email: 'recipient@example.com',
          firstName: 'Jane',
          lastName: 'Doe',
        },
      });

      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'ev-1',
          type: 'DELIVERED',
          source: 'WORKER',
          providerMessageId: 'msg-1',
          metadata: {},
          occurredAt: new Date('2026-08-04T10:00:05Z'),
        },
      ]);

      const result = await service.getRecipientTimeline(
        mockAccountId,
        mockCampaignId,
        mockRecipientId,
      );

      expect(result.recipient.email).toBe('recipient@example.com');
      expect(result.recipient.name).toBe('Jane Doe');
      expect(result.events).toHaveLength(1);
      expect(result.events[0]!.type).toBe('DELIVERED');
    });

    it('should throw NotFoundException if recipient is not found', async () => {
      (prisma.campaignRecipient.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.getRecipientTimeline(
          mockAccountId,
          mockCampaignId,
          'invalid-recip',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('exportCampaignReport', () => {
    it('should generate valid CSV formatted content', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
        id: mockCampaignId,
        name: 'Newsletter #1',
      });

      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValue([
        {
          deliveryStatus: 'SENT',
          failureReason: null,
          sentAt: new Date('2026-08-04T10:00:00Z'),
          failedAt: null,
          queuedAt: new Date('2026-08-04T09:59:00Z'),
          contact: {
            email: 'user@example.com',
            firstName: 'John',
            lastName: 'Smith',
          },
        },
      ]);

      const result = await service.exportCampaignReport(
        mockAccountId,
        mockCampaignId,
      );

      expect(result.filename).toContain('campaign_report_Newsletter__1_');
      expect(result.contentType).toBe('text/csv');
      expect(result.content).toContain(
        '"Recipient Email","First Name","Last Name","Delivery Status"',
      );
      expect(result.content).toContain(
        '"user@example.com","John","Smith","SENT"',
      );
    });
  });
});
