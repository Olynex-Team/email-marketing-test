import { CampaignWorker } from './campaign.worker';
import { prisma } from '@repo/database';
import { DatabaseSuppressionEngine } from '@repo/email';

jest.mock('@repo/database', () => ({
  prisma: {
    campaign: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    campaignRecipient: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
    campaignEvent: {
      create: jest.fn(),
    },
  },
}));

describe('CampaignWorker', () => {
  let worker: CampaignWorker;
  let mockSuppressionEngine: jest.Mocked<DatabaseSuppressionEngine>;
  let mockLogger: any;
  let mockQueueService: any;

  beforeEach(() => {
    mockSuppressionEngine = {
      getSuppressedEmails: jest.fn(),
    } as any;

    mockLogger = {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    mockQueueService = {
      addJob: jest.fn(),
      addBulk: jest.fn(),
    };

    worker = new CampaignWorker(mockQueueService);
    (worker as any).suppressionEngine = mockSuppressionEngine;
    (worker as any).logger = mockLogger;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Pre-Queue Suppression Filtering', () => {
    it('should correctly filter mixed-case suppressed emails', async () => {
      const payload = {
        campaignId: 'camp_1',
        accountId: 'acc_1',
      };

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: 'camp_1',
        accountId: 'acc_1',
        status: 'PENDING',
      });

      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'rec_1', contact: { email: 'Alice@example.com' } },
        { id: 'rec_2', contact: { email: 'bob@example.com' } },
        { id: 'rec_3', contact: { email: ' Charlie@Example.com ' } },
      ]).mockResolvedValueOnce([]); // end of pagination

      // DatabaseSuppressionEngine normalizes everything to lowercase internally for the returned Set
      mockSuppressionEngine.getSuppressedEmails.mockResolvedValue(
        new Set(['alice@example.com', 'charlie@example.com']),
      );

      await (worker as any).handleInitiateSend(payload);

      expect(prisma.campaignRecipient.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['rec_1', 'rec_3'] } },
        data: expect.objectContaining({
          deliveryStatus: 'FAILED',
          failureReason: 'Suppressed before sending',
        }),
      });

      // Valid recipient is bob
      expect(mockQueueService.addBulk).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'email-send-campaign-email',
            data: expect.objectContaining({
              campaignRecipientId: 'rec_2',
            }),
          }),
        ]),
      );
    });
  });
});
