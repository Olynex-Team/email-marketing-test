import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TrackingService } from './tracking.service';
import { prisma } from '@repo/database';

jest.mock('@repo/database', () => ({
  prisma: {
    trackingEvent: {
      create: jest.fn(),
      createMany: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
    },
    campaign: {
      findFirst: jest.fn(),
    },
    campaignRecipient: {
      findFirst: jest.fn(),
    },
    contact: {
      findFirst: jest.fn(),
    },
  },
}));

describe('TrackingService', () => {
  let service: TrackingService;

  const mockAccountId = 'acc-123';
  const mockCampaignId = 'camp-456';
  const mockRecipientId = 'recip-789';
  const mockContactId = 'contact-101';
  const mockSenderId = 'sender-202';
  const mockProviderId = 'provider-303';
  const mockEventId = 'event-999';

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [TrackingService],
    }).compile();

    service = module.get<TrackingService>(TrackingService);
  });

  describe('createEvent', () => {
    it('should create a single tracking event with correct parameters', async () => {
      const mockCreatedEvent = {
        id: mockEventId,
        accountId: mockAccountId,
        campaignId: mockCampaignId,
        campaignRecipientId: mockRecipientId,
        contactId: mockContactId,
        senderIdentityId: mockSenderId,
        providerId: mockProviderId,
        type: 'DELIVERED',
        source: 'WORKER',
        providerMessageId: 'ses-msg-abc-123',
        metadata: { from: 'support@olynex.com' },
        occurredAt: new Date(),
        createdAt: new Date(),
      };

      (prisma.trackingEvent.create as jest.Mock).mockResolvedValue(
        mockCreatedEvent,
      );

      const result = await service.createEvent(mockAccountId, {
        campaignId: mockCampaignId,
        campaignRecipientId: mockRecipientId,
        contactId: mockContactId,
        senderIdentityId: mockSenderId,
        providerId: mockProviderId,
        type: 'DELIVERED',
        source: 'WORKER',
        providerMessageId: 'ses-msg-abc-123',
        metadata: { from: 'support@olynex.com' },
      });

      expect(prisma.trackingEvent.create).toHaveBeenCalledTimes(1);
      expect(result.id).toBe(mockEventId);
      expect(result.type).toBe('DELIVERED');
      expect(result.providerMessageId).toBe('ses-msg-abc-123');
    });

    it('should create an anonymous tracking event when contactId is omitted', async () => {
      const mockAnonymousEvent = {
        id: mockEventId,
        accountId: mockAccountId,
        contactId: null,
        type: 'LANDING_PAGE_VIEWED',
        source: 'LANDING_PAGE',
      };

      (prisma.trackingEvent.create as jest.Mock).mockResolvedValue(
        mockAnonymousEvent,
      );

      const result = await service.createEvent(mockAccountId, {
        type: 'LANDING_PAGE_VIEWED',
        source: 'LANDING_PAGE',
      } as any);

      expect(prisma.trackingEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            accountId: mockAccountId,
            contactId: null,
            type: 'LANDING_PAGE_VIEWED',
          }),
        }),
      );
      expect(result.id).toBe(mockEventId);
    });
  });

  describe('createManyEvents', () => {
    it('should batch append events using createMany', async () => {
      (prisma.trackingEvent.createMany as jest.Mock).mockResolvedValue({
        count: 2,
      });

      const result = await service.createManyEvents(mockAccountId, [
        {
          contactId: 'c-1',
          type: 'DELIVERED',
          providerMessageId: 'msg-1',
        },
        {
          contactId: 'c-2',
          type: 'FAILED',
          metadata: { error: 'Invalid address' },
        },
      ]);

      expect(prisma.trackingEvent.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({
            accountId: mockAccountId,
            contactId: 'c-1',
            type: 'DELIVERED',
            providerMessageId: 'msg-1',
          }),
          expect.objectContaining({
            accountId: mockAccountId,
            contactId: 'c-2',
            type: 'FAILED',
          }),
        ]),
      });
      expect(result.count).toBe(2);
    });

    it('should return { count: 0 } if array is empty', async () => {
      const result = await service.createManyEvents(mockAccountId, []);
      expect(result).toEqual({ count: 0 });
      expect(prisma.trackingEvent.createMany).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated events filtered by accountId and optional query params', async () => {
      const mockEvents = [
        { id: 'e-1', accountId: mockAccountId, type: 'DELIVERED' },
        { id: 'e-2', accountId: mockAccountId, type: 'OPENED' },
      ];

      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue(
        mockEvents,
      );
      (prisma.trackingEvent.count as jest.Mock).mockResolvedValue(2);

      const result = await service.findAll(mockAccountId, {
        page: 1,
        limit: 10,
        type: 'DELIVERED',
        campaignId: mockCampaignId,
      });

      expect(prisma.trackingEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId: mockAccountId,
            type: 'DELIVERED',
            campaignId: mockCampaignId,
          }),
          take: 10,
          skip: 0,
        }),
      );
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.totalPages).toBe(1);
    });

    it('should apply date range filters when provided', async () => {
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.trackingEvent.count as jest.Mock).mockResolvedValue(0);

      await service.findAll(mockAccountId, {
        startDate: '2026-08-01T00:00:00Z',
        endDate: '2026-08-04T23:59:59Z',
      });

      expect(prisma.trackingEvent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId: mockAccountId,
            occurredAt: {
              gte: new Date('2026-08-01T00:00:00Z'),
              lte: new Date('2026-08-04T23:59:59Z'),
            },
          }),
        }),
      );
    });
  });

  describe('findById', () => {
    it('should return single event with relations', async () => {
      const mockEvent = {
        id: mockEventId,
        accountId: mockAccountId,
        type: 'DELIVERED',
      };

      (prisma.trackingEvent.findFirst as jest.Mock).mockResolvedValue(
        mockEvent,
      );

      const result = await service.findById(mockAccountId, mockEventId);
      expect(result.id).toBe(mockEventId);
      expect(prisma.trackingEvent.findFirst).toHaveBeenCalledWith({
        where: { id: mockEventId, accountId: mockAccountId },
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if event does not exist or belongs to another tenant', async () => {
      (prisma.trackingEvent.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.findById(mockAccountId, 'non-existent'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByCampaign', () => {
    it('should return campaign tracking events if campaign exists and belongs to account', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
        id: mockCampaignId,
        name: 'Summer Sale',
      });
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        { id: 'e-1' },
      ]);
      (prisma.trackingEvent.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findByCampaign(
        mockAccountId,
        mockCampaignId,
        {},
      );
      expect(result.data).toHaveLength(1);
    });

    it('should throw NotFoundException if campaign not found for account', async () => {
      (prisma.campaign.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.findByCampaign(mockAccountId, 'other-campaign', {}),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByRecipient', () => {
    it('should return recipient timeline ordered chronologically', async () => {
      (prisma.campaignRecipient.findFirst as jest.Mock).mockResolvedValue({
        id: mockRecipientId,
        campaignId: mockCampaignId,
        contactId: mockContactId,
        deliveryStatus: 'SENT',
      });

      const timelineEvents = [
        {
          id: 'e-1',
          type: 'DELIVERED',
          occurredAt: new Date('2026-08-04T10:00:00Z'),
        },
        {
          id: 'e-2',
          type: 'OPENED',
          occurredAt: new Date('2026-08-04T10:05:00Z'),
        },
      ];
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue(
        timelineEvents,
      );

      const result = await service.findByRecipient(
        mockAccountId,
        mockRecipientId,
      );

      expect(result.recipient.id).toBe(mockRecipientId);
      expect(result.events).toHaveLength(2);
      expect(prisma.trackingEvent.findMany).toHaveBeenCalledWith({
        where: {
          accountId: mockAccountId,
          campaignRecipientId: mockRecipientId,
        },
        orderBy: { occurredAt: 'asc' },
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if recipient does not belong to account', async () => {
      (prisma.campaignRecipient.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.findByRecipient(mockAccountId, 'foreign-recip'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByContact', () => {
    it('should return complete event history for contact', async () => {
      (prisma.contact.findFirst as jest.Mock).mockResolvedValue({
        id: mockContactId,
        email: 'user@example.com',
      });
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        { id: 'e-1' },
      ]);
      (prisma.trackingEvent.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findByContact(
        mockAccountId,
        mockContactId,
        {},
      );
      expect(result.data).toHaveLength(1);
    });

    it('should throw NotFoundException if contact does not exist or belongs to another account', async () => {
      (prisma.contact.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.findByContact(mockAccountId, 'foreign-contact', {}),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
