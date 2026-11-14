import { Test, TestingModule } from '@nestjs/testing';
import { EmailWorker } from './email.worker';
import { OutboundWebhookDispatcherService } from '../outbound-webhook/outbound-webhook.dispatcher';
import { EmailJobActions, SendTransactionalEmailPayload } from '@repo/queue';

// Mocks
const mockWebhookDispatcher = {
  dispatch: jest.fn(),
};

jest.mock('@repo/database', () => ({
  prisma: {
    transactionalEmail: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    campaign: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    campaignRecipient: {
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    accountSettings: {
      findUnique: jest.fn(),
    },
    trackingEvent: {
      create: jest.fn(),
      createMany: jest.fn(),
    },
    campaignEvent: {
      create: jest.fn(),
    },
    domainVerification: {
      findFirst: jest.fn(),
    },
    senderIdentity: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn(async (queries) => {
      const results = [];
      for (const query of queries) {
        results.push(await query);
      }
      return results;
    }),
    transactionalEmailPayload: {
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  }
}));

import { prisma } from '@repo/database';

jest.mock('@repo/email', () => ({
  EmailProviderFactory: {
    create: jest.fn(),
  },
  decryptCredentials: jest.fn().mockReturnValue({}),
  LinkRewriteService: jest.fn().mockImplementation(() => ({
    processEmailContent: jest.fn().mockImplementation((html) => Promise.resolve(html)),
  })),
  DatabaseSuppressionEngine: jest.fn().mockImplementation(() => ({
    getSuppressedEmails: jest.fn().mockResolvedValue(new Set()),
  })),
  TemplateEngineService: jest.fn().mockImplementation(() => ({
    compile: jest.fn().mockReturnValue([]),
    render: jest.fn().mockReturnValue("mocked html content"),
  })),
  generateUnsubscribeToken: jest.fn().mockReturnValue("mock_token"),
  TrackingTokenGenerator: jest.fn(),
  htmlToPlainText: jest.fn((html: string) => html.replace(/<[^>]+>/g, " ").trim()),
  formatSenderAddress: jest.fn((email: string, name?: string | null) =>
    name ? `"${name}" <${email}>` : email,
  ),
  injectPreheaderHtml: jest.fn((html: string) => html),
  injectComplianceFooterHtml: jest.fn((html: string) => html),
}));

import { EmailProviderFactory } from '@repo/email';

describe('EmailWorker', () => {
  let worker: EmailWorker;
  let mockEmailProvider: any;

  beforeEach(async () => {
    mockEmailProvider = {
      sendEmail: jest.fn(),
    };

    (EmailProviderFactory.create as jest.Mock).mockReturnValue(mockEmailProvider);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailWorker,
        {
          provide: OutboundWebhookDispatcherService,
          useValue: mockWebhookDispatcher,
        },
      ],
    }).compile();

    worker = module.get<EmailWorker>(EmailWorker);

    // Default mock setup for successful resolution
    (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
      id: 'sender_1',
      accountId: 'acc_1',
      status: 'VERIFIED',
      name: 'Test Sender',
      email: 'test@example.com',
      provider: {
        id: 'prov_1',
        type: 'SENDGRID',
        status: 'ACTIVE',
        credentials: 'encrypted',
      },
    });
    
    (prisma.transactionalEmail.update as jest.Mock).mockImplementation(async ({ data }: any) => ({
      id: 'tx_123',
      createdAt: new Date(),
      to: 'test@example.com',
      ...data
    }));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const baseJob = {
    id: 'job_1',
    name: EmailJobActions.SEND_TRANSACTIONAL,
    data: {
      transactionalEmailId: 'tx_123',
      accountId: 'acc_1',
      senderIdentityId: 'sender_1',
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test</p>',
    } as SendTransactionalEmailPayload,
  } as any;

  describe('Transactional Email Processing', () => {
    it('Test A — QUEUED guard allows provider send', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'QUEUED',
        createdAt: new Date(),
      });
      mockEmailProvider.sendEmail.mockResolvedValue({ success: true, messageId: 'msg_1' });

      await worker.process(baseJob);

      expect(mockEmailProvider.sendEmail).toHaveBeenCalled();
      expect(prisma.$transaction).toHaveBeenCalled(); // Success update
    });

    it('Test B — SENT guard skips safely', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'SENT',
        createdAt: new Date(),
      });

      const result = await worker.process(baseJob);

      expect(result).toEqual({ status: 'skipped', reason: 'not_queued' });
      expect(mockEmailProvider.sendEmail).not.toHaveBeenCalled();
    });

    it('Test C — FAILED guard skips safely', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'FAILED',
        createdAt: new Date(),
      });

      const result = await worker.process(baseJob);

      expect(result).toEqual({ status: 'skipped', reason: 'not_queued' });
      expect(mockEmailProvider.sendEmail).not.toHaveBeenCalled();
    });

    it('Test D — Retryable provider failure throws, keeps payload, status unchanged', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'QUEUED',
        createdAt: new Date(),
      });
      
      const retryableError = new Error('Connection reset');
      mockEmailProvider.sendEmail.mockRejectedValue(retryableError);

      await expect(worker.process(baseJob)).rejects.toThrow('Connection reset');

      // Status should NOT have been updated to FAILED
      expect(prisma.transactionalEmail.update).not.toHaveBeenCalled();
      expect(prisma.transactionalEmailPayload.deleteMany).not.toHaveBeenCalled();
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('Test E — Permanent provider failure updates to FAILED, deletes payload', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'QUEUED',
        createdAt: new Date(),
      });
      
      mockEmailProvider.sendEmail.mockResolvedValue({
        success: false,
        error: 'Hard bounce',
      });

      const result = await worker.process(baseJob);

      expect(result).toEqual({ status: 'failed', reason: 'permanent' }); // worker process returns failed so BullMQ doesn't retry
      
      // Look at the transaction queries
      expect(prisma.$transaction).toHaveBeenCalled();
      const queries = (prisma.$transaction as jest.Mock).mock.calls[0][0];
      expect(queries).toHaveLength(2);
      
      // Assuming update is the first promise passed to transaction (if it's array)
      expect(prisma.transactionalEmail.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'tx_123' },
          data: { status: 'FAILED', error: 'Hard bounce' },
        })
      );
      
      expect(prisma.transactionalEmailPayload.deleteMany).toHaveBeenCalledWith({
        where: { transactionalEmailId: 'tx_123' },
      });
    });

    it('Test F — Successful provider send updates to SENT, deletes payload', async () => {
      (prisma.transactionalEmail.findUnique as jest.Mock).mockResolvedValue({
        id: 'tx_123',
        status: 'QUEUED',
        createdAt: new Date(),
      });
      
      mockEmailProvider.sendEmail.mockResolvedValue({
        success: true,
        messageId: 'msg_success',
      });

      const result = await worker.process(baseJob);

      expect(result).toEqual({ status: 'success' });
      
      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.transactionalEmail.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'tx_123' },
          data: { status: 'SENT', providerMessageId: 'msg_success' },
        })
      );
      
      expect(prisma.transactionalEmailPayload.deleteMany).toHaveBeenCalledWith({
        where: { transactionalEmailId: 'tx_123' },
      });
    });
  });


});
