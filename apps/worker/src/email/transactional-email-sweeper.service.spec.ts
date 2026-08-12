import { Test, TestingModule } from '@nestjs/testing';
import { TransactionalEmailSweeperService } from './transactional-email-sweeper.service';
import { getQueueToken } from '@nestjs/bullmq';
import { EMAIL_QUEUE_NAME, EmailJobActions } from '@repo/queue';

// Mock prisma
jest.mock('@repo/database', () => {
  const transactionalEmailMock = {
    findMany: jest.fn(),
    update: jest.fn(),
  };
  return {
    prisma: {
      transactionalEmail: transactionalEmailMock,
    },
  };
});

import { prisma } from '@repo/database';

describe('TransactionalEmailSweeperService', () => {
  let service: TransactionalEmailSweeperService;
  let emailQueue: any;

  beforeEach(async () => {
    emailQueue = {
      getJob: jest.fn(),
      add: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionalEmailSweeperService,
        {
          provide: getQueueToken(EMAIL_QUEUE_NAME),
          useValue: emailQueue,
        },
      ],
    }).compile();

    service = module.get<TransactionalEmailSweeperService>(TransactionalEmailSweeperService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('sweepStaleEmails', () => {
    it('Test E — Orphaned QUEUED record (recovery)', async () => {
      // QUEUED, stale, no BullMQ job, payload exists -> one recovery job created
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'tx_stale',
          status: 'QUEUED',
          accountId: 'acc_123',
          payload: { html: '<p>Hi</p>' },
        },
      ]);
      emailQueue.getJob.mockResolvedValue(null);

      await service.sweepStaleEmails();

      expect(emailQueue.add).toHaveBeenCalledTimes(1);
      expect(emailQueue.add).toHaveBeenCalledWith(
        EmailJobActions.SEND_TRANSACTIONAL,
        expect.objectContaining({ transactionalEmailId: 'tx_stale', html: '<p>Hi</p>' }),
        { jobId: 'tx_stale' },
      );
    });

    it('Test B — Existing waiting job (no duplicate)', async () => {
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_waiting', status: 'QUEUED', payload: { html: '' } },
      ]);
      emailQueue.getJob.mockResolvedValue({ getState: () => 'waiting' });

      await service.sweepStaleEmails();
      expect(emailQueue.add).not.toHaveBeenCalled();
    });

    it('Test C — Existing delayed job (no duplicate)', async () => {
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_delayed', status: 'QUEUED', payload: { html: '' } },
      ]);
      emailQueue.getJob.mockResolvedValue({ getState: () => 'delayed' });

      await service.sweepStaleEmails();
      expect(emailQueue.add).not.toHaveBeenCalled();
    });

    it('Test D — Existing active job (no duplicate)', async () => {
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_active', status: 'QUEUED', payload: { html: '' } },
      ]);
      emailQueue.getJob.mockResolvedValue({ getState: () => 'active' });

      await service.sweepStaleEmails();
      expect(emailQueue.add).not.toHaveBeenCalled();
    });

    it('Test M — Redis unavailable during recovery (process remains healthy)', async () => {
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_stale', status: 'QUEUED', payload: { html: '' } },
      ]);
      emailQueue.getJob.mockRejectedValue(new Error('Redis connection failed'));

      // Should not throw, should log error and exit safely
      await expect(service.sweepStaleEmails()).resolves.not.toThrow();
    });

    it('Test N — Missing payload marks as FAILED', async () => {
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_stale', status: 'QUEUED', payload: null },
      ]);

      await service.sweepStaleEmails();

      expect(prisma.transactionalEmail.update).toHaveBeenCalledWith({
        where: { id: 'tx_stale' },
        data: {
          status: 'FAILED',
          error: 'Recovery payload missing (unrecoverable state)',
        }
      });
      expect(emailQueue.add).not.toHaveBeenCalled();
    });

    it('Test O — Duplicate Sweeper Concurrency', async () => {
      // Simulate two sweepers reading the same stale record
      (prisma.transactionalEmail.findMany as jest.Mock).mockResolvedValue([
        { id: 'tx_stale', status: 'QUEUED', accountId: 'acc_1', messageId: 'msg_1', senderIdentityId: 'sender_1', to: 'test@example.com', trackOpens: true, trackClicks: true, payload: { html: '<p>Test</p>' } },
      ]);
      emailQueue.getJob.mockResolvedValue(null); // Job absent for both

      // Simulate first sweeper adding the job successfully
      emailQueue.add.mockResolvedValueOnce({ id: 'tx_stale' });

      // Run Sweeper A
      await service.sweepStaleEmails();
      expect(emailQueue.add).toHaveBeenCalledTimes(1);

      // Simulate second sweeper running right after (or concurrently)
      // For BullMQ v5+, a duplicate add returns the existing job instance (no throw).
      emailQueue.add.mockResolvedValueOnce({ id: 'tx_stale' }); 

      await service.sweepStaleEmails();
      
      // Because deterministic jobId is used, the mock logic here reflects how BullMQ natively 
      // resolves duplicate adds to the same job instance. The test passes without crashing.
      expect(emailQueue.add).toHaveBeenCalledTimes(2);
      expect(emailQueue.add.mock.calls[0][2]).toEqual({ jobId: 'tx_stale' });
      expect(emailQueue.add.mock.calls[1][2]).toEqual({ jobId: 'tx_stale' });
    });
  });
});
