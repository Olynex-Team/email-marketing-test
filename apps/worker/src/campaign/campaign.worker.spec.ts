import { CampaignWorker } from './campaign.worker';
import { CampaignJobActions, EmailJobActions } from '@repo/queue';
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
      getJob: jest.fn().mockResolvedValue(null),
    };

    worker = new CampaignWorker(mockQueueService);
    (worker as any).suppressionEngine = mockSuppressionEngine;
    (worker as any).logger = mockLogger;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Pre-Queue Suppression Filtering', () => {
    it('should set sentAt to current date when transitioning to SENDING if not already set', async () => {
      const payload = { accountId: 'acc_1', campaignId: 'camp_1' };
      const job = { name: CampaignJobActions.INITIATE_SEND, data: payload, attemptsMade: 1 } as any;

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({ id: 'camp_1', status: 'QUEUED', accountId: 'acc_1', sentAt: null });
      (worker as any).dispatchRecipientsInBatches = jest.fn().mockResolvedValue({ totalValid: 10, totalSuppressed: 0 });

      await worker.process(job);

      expect(prisma.campaign.update).toHaveBeenCalledWith({
        where: { id: 'camp_1' },
        data: { status: 'SENDING', sentAt: expect.any(Date) }
      });
    });

    it('should NOT overwrite sentAt if already set', async () => {
      const payload = { accountId: 'acc_1', campaignId: 'camp_1' };
      const job = { name: CampaignJobActions.INITIATE_SEND, data: payload, attemptsMade: 1 } as any;
      
      const existingDate = new Date('2026-01-01');
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({ id: 'camp_1', status: 'SENDING', accountId: 'acc_1', sentAt: existingDate });
      (worker as any).dispatchRecipientsInBatches = jest.fn().mockResolvedValue({ totalValid: 10, totalSuppressed: 0 });

      await worker.process(job);

      expect(prisma.campaign.update).toHaveBeenCalledWith({
        where: { id: 'camp_1' },
        data: { status: 'SENDING', sentAt: existingDate }
      });
    });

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
          deliveryStatus: 'SUPPRESSED',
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
  describe('Retry State Safety & Job Replacement', () => {
    const payload = { accountId: 'acc_1', campaignId: 'camp_1' };
    let mockJob: any;

    beforeEach(() => {
      mockJob = {
        name: CampaignJobActions.RETRY_FAILED,
        data: payload,
        attemptsMade: 1,
      };

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: 'camp_1',
        accountId: 'acc_1',
        status: 'COMPLETED',
      });
      
      mockSuppressionEngine.getSuppressedEmails.mockResolvedValue(new Set());
    });

    it('Test A: FAILED recipient + existing FAILED BullMQ job -> old terminal job handled -> exactly one new executable job exists', async () => {
      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'rec_1', contact: { email: 'test@example.com' } },
      ]).mockResolvedValueOnce([]);

      const mockOldJob = {
        getState: jest.fn().mockResolvedValue('failed'),
        remove: jest.fn().mockResolvedValue(undefined),
      };
      mockQueueService.getJob.mockImplementation((id: string) => id === 'rec_1' ? mockOldJob : null);

      await (worker as any).handleRetryFailed(payload);

      expect(mockOldJob.remove).toHaveBeenCalled();
      expect(mockQueueService.addBulk).toHaveBeenCalledWith([{
        name: EmailJobActions.SEND_CAMPAIGN_EMAIL,
        data: expect.any(Object),
        opts: expect.objectContaining({ jobId: 'rec_1' }),
      }]);
    });

    it('Test B: FAILED recipient + no existing job -> one new job', async () => {
      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'rec_2', contact: { email: 'test@example.com' } },
      ]).mockResolvedValueOnce([]);
      
      mockQueueService.getJob.mockResolvedValue(null);

      await (worker as any).handleRetryFailed(payload);

      expect(mockQueueService.addBulk).toHaveBeenCalledWith([{
        name: EmailJobActions.SEND_CAMPAIGN_EMAIL,
        data: expect.any(Object),
        opts: expect.objectContaining({ jobId: 'rec_2' }),
      }]);
    });

    it('Test C & D: FAILED recipient + WAITING/ACTIVE job -> no duplicate job', async () => {
      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'rec_3', contact: { email: 'test@example.com' } },
        { id: 'rec_4', contact: { email: 'test2@example.com' } },
      ]).mockResolvedValueOnce([]);

      mockQueueService.getJob.mockImplementation((id: string) => {
        if (id === 'rec_3') return { getState: jest.fn().mockResolvedValue('waiting') };
        if (id === 'rec_4') return { getState: jest.fn().mockResolvedValue('active') };
        return null;
      });

      await (worker as any).handleRetryFailed(payload);

      // addBulk shouldn't be called because both jobs are preserved
      expect(mockQueueService.addBulk).not.toHaveBeenCalled();
    });

    it('Test E & F: SENT/QUEUED recipient -> cannot be retried', async () => {
      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([]);
      
      // Prisma updateMany handles the status filtering by specifically requiring deliveryStatus: "FAILED"
      await (worker as any).handleRetryFailed(payload);

      expect(prisma.campaignRecipient.updateMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          deliveryStatus: 'FAILED', // Ensuring it only targets FAILED recipients
        }),
        data: expect.any(Object)
      });
    });

    it('Test G: Deterministic jobId remains: campaignRecipient.id', async () => {
      (prisma.campaignRecipient.findMany as jest.Mock).mockResolvedValueOnce([
        { id: 'rec_deterministic', contact: { email: 'test@example.com' } },
      ]).mockResolvedValueOnce([]);
      mockQueueService.getJob.mockResolvedValue(null);

      await (worker as any).handleRetryFailed(payload);

      expect(mockQueueService.addBulk).toHaveBeenCalledWith([expect.objectContaining({
        opts: expect.objectContaining({ jobId: 'rec_deterministic' })
      })]);
    });
  });
  });
});

