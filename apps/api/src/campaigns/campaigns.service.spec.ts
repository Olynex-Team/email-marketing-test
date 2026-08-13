import { Test, TestingModule } from '@nestjs/testing';
import { CampaignsService } from './campaigns.service';
import { SegmentsService } from '../segments/segments.service';
import { DomainsService } from '../domains/domains.service';
import { SenderIdentitiesService } from '../sender-identities/sender-identities.service';
import { getQueueToken } from '@nestjs/bullmq';
import { EMAIL_QUEUE_NAME, CAMPAIGN_QUEUE_NAME } from '@repo/queue';
import { prisma, Prisma } from '@repo/database';

jest.mock('@repo/database', () => {
  const actual = jest.requireActual('@repo/database');
  return {
    ...actual,
    prisma: {
      campaign: {
        findFirst: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      contact: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      campaignRecipient: {
        findMany: jest.fn(),
        deleteMany: jest.fn(),
        createMany: jest.fn(),
        count: jest.fn(),
      },
      campaignEvent: {
        create: jest.fn(),
      },
      segment: {
        findMany: jest.fn(),
      },
      list: {
        findMany: jest.fn(),
      },
      tag: {
        findMany: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    },
  };
});

describe('CampaignsService - updateAudience (Batched & Idempotent)', () => {
  let service: CampaignsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        {
          provide: SegmentsService,
          useValue: { buildWhereClause: jest.fn().mockReturnValue({}) },
        },
        {
          provide: DomainsService,
          useValue: {},
        },
        {
          provide: SenderIdentitiesService,
          useValue: {},
        },
        {
          provide: getQueueToken(EMAIL_QUEUE_NAME),
          useValue: {},
        },
        {
          provide: getQueueToken(CAMPAIGN_QUEUE_NAME),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
    jest.clearAllMocks();
  });

  it('should process large audiences in batches safely', async () => {
    const accountId = 'acc_1';
    const campaignId = 'camp_1';
    const dto = { listIds: ['list_1'], tagIds: [], segmentIds: [] };

    (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
      id: campaignId,
      accountId,
      status: 'DRAFT',
    });

    const fakeContacts = Array.from({ length: 2500 }, (_, i) => ({ id: `contact_${i}` }));
    (prisma.contact.findMany as jest.Mock).mockResolvedValue(fakeContacts);
    (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValue([]);

    await service.updateAudience(accountId, campaignId, dto);

    // Initial snapshot nullification
    expect(prisma.campaign.update).toHaveBeenNthCalledWith(1, {
      where: { id: campaignId },
      data: {
        audience: dto,
        audienceSnapshot: Prisma.DbNull,
      },
    });

    // 3 batches for 2500 contacts
    expect(prisma.campaignRecipient.createMany).toHaveBeenCalledTimes(3);
    expect((prisma.campaignRecipient.createMany as jest.Mock).mock.calls[0][0].data).toHaveLength(1000);
    expect((prisma.campaignRecipient.createMany as jest.Mock).mock.calls[1][0].data).toHaveLength(1000);
    expect((prisma.campaignRecipient.createMany as jest.Mock).mock.calls[2][0].data).toHaveLength(500);

    // Final snapshot persisting
    expect(prisma.campaign.update).toHaveBeenLastCalledWith({
      where: { id: campaignId },
      data: expect.objectContaining({
        audienceSnapshot: expect.objectContaining({
          recipientCount: 2500
        })
      })
    });
  });

  it('should handle partial deletions idempotently without destroying valid rows', async () => {
    const accountId = 'acc_1';
    const campaignId = 'camp_1';
    const dto = { listIds: ['list_1'], tagIds: [], segmentIds: [] };

    (prisma.campaign.findFirst as jest.Mock).mockResolvedValue({
      id: campaignId,
      accountId,
      status: 'DRAFT',
    });

    (prisma.contact.findMany as jest.Mock).mockResolvedValue([{ id: 'contact_1' }, { id: 'contact_2' }]);

    (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValue([
      { contactId: 'contact_2' },
      { contactId: 'contact_3' },
    ]);

    await service.updateAudience(accountId, campaignId, dto);

    expect(prisma.campaignRecipient.deleteMany).toHaveBeenCalledTimes(1);
    expect(prisma.campaignRecipient.deleteMany).toHaveBeenCalledWith({
      where: {
        campaignId,
        accountId,
        contactId: { in: ['contact_3'] }
      }
    });

    expect(prisma.campaignRecipient.createMany).toHaveBeenCalledTimes(1);
    expect((prisma.campaignRecipient.createMany as jest.Mock).mock.calls[0][0].data).toHaveLength(2);
    expect((prisma.campaignRecipient.createMany as jest.Mock).mock.calls[0][0].skipDuplicates).toBe(true);
  });
});
