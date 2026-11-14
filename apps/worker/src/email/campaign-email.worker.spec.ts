import { Test, TestingModule } from '@nestjs/testing';
import { CampaignEmailWorker } from './campaign-email.worker';
import { OutboundWebhookDispatcherService } from '../outbound-webhook/outbound-webhook.dispatcher';
import { EmailJobActions, SendCampaignEmailPayload } from '@repo/queue';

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
  },
  resolveTenantId: jest.fn().mockImplementation(async (prisma, id) => id),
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
    getWorkspaceSuppressions: jest.fn().mockResolvedValue(new Set()),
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

describe('CampaignEmailWorker', () => {
  let worker: CampaignEmailWorker;
  let mockEmailProvider: any;

  beforeEach(async () => {
    mockEmailProvider = {
      sendEmail: jest.fn(),
    };

    (EmailProviderFactory.create as jest.Mock).mockReturnValue(mockEmailProvider);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignEmailWorker,
        {
          provide: OutboundWebhookDispatcherService,
          useValue: mockWebhookDispatcher,
        },
      ],
    }).compile();

    worker = module.get<CampaignEmailWorker>(CampaignEmailWorker);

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

  it('should initialize Redis counter from PostgreSQL if key is missing (Restart Safety)', async () => {
    const payload = { accountId: 'acc_1', campaignId: 'camp_1', campaignRecipientId: 'rec_1' };
    const job = { name: EmailJobActions.SEND_CAMPAIGN_EMAIL, data: payload, attemptsMade: 1 } as any;

    (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
      id: 'camp_1', accountId: 'acc_1',
      campaignContent: { htmlContent: 'test', subject: 'test' },
      audienceSnapshot: { recipientCount: 10 }
    });
    (prisma.campaignRecipient.findUnique as jest.Mock).mockResolvedValue({
      id: 'rec_1', contactId: 'con_1', deliveryStatus: 'QUEUED',
      contact: { email: 'test@example.com' },
      campaign: { id: 'camp_1', senderIdentityId: 'sender_1' }
    });
    (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({ status: 'ACTIVE', verificationStatus: 'VERIFIED', purposes: ['SENDING'] });
    (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
      email: 'test@example.com',
      provider: { id: 'prov_1', status: 'ACTIVE', deletedAt: null, type: 'SES', credentials: 'mocked' }
    });
    
    const mockRedisClient = {
      exists: jest.fn().mockResolvedValue(0), // Key missing
      set: jest.fn().mockResolvedValue('OK'), // Lock acquired
      del: jest.fn().mockResolvedValue(1),
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
    };
    jest.spyOn(worker as any, 'worker', 'get').mockReturnValue({ client: Promise.resolve(mockRedisClient) });

    (prisma.campaignRecipient.count as jest.Mock)
      .mockResolvedValueOnce(5) // terminalCount
      .mockResolvedValueOnce(10) // remainingCount

    mockEmailProvider.sendEmail.mockResolvedValue({ success: true, messageId: 'msg_1' });

    await worker.process(job);

    expect(mockRedisClient.exists).toHaveBeenCalledWith('campaign_processed:camp_1');
    expect(mockRedisClient.set).toHaveBeenCalledWith('lock:campaign_processed:camp_1', '1', 'NX', 'EX', 10);
    expect(mockRedisClient.set).toHaveBeenCalledWith('campaign_processed:camp_1', 4, 'EX', 86400); // Math.max(0, 5 - 1)
    expect(mockRedisClient.del).toHaveBeenCalledWith('lock:campaign_processed:camp_1');
  });

  describe('Campaign Email Processing', () => {
    let mockSuppressionEngine: any;
    let mockTemplateEngine: any;

    beforeEach(() => {
      mockSuppressionEngine = {
        getSuppressedEmails: jest.fn().mockResolvedValue(new Set()),
        getWorkspaceSuppressions: jest.fn().mockResolvedValue(new Set()),
      };
      (worker as any).suppressionEngine = mockSuppressionEngine;

      mockTemplateEngine = {
        compile: jest.fn().mockReturnValue(['compiled']),
        render: jest.fn().mockReturnValue('<p>Rendered html content</p>'),
      };
      (worker as any).templateEngine = mockTemplateEngine;
    });

    it('should correctly process campaign chunks and generate compliance headers', async () => {
      const payload = {
        accountId: 'acc_1',
        campaignId: 'camp_1',
        campaignRecipientId: 'rec_1',
      };
      const job = { name: EmailJobActions.SEND_CAMPAIGN_EMAIL, data: payload, attemptsMade: 1, opts: {} } as any;

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: 'camp_1',
        accountId: 'acc_1',
        campaignContent: { htmlContent: '<p>Hi {{firstName}}</p>', subject: 'Subject' }
      });

      (prisma.campaignRecipient.count as jest.Mock).mockResolvedValue(0);

      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        status: 'ACTIVE',
        verificationStatus: 'VERIFIED',
        purposes: ['SENDING']
      });

      (prisma.campaignRecipient.findUnique as jest.Mock).mockResolvedValue({
        id: 'rec_1', 
        contactId: 'con_1', 
        deliveryStatus: 'QUEUED',
        contact: { email: 'user@example.com', firstName: 'User' },
        campaign: {
          id: 'camp_1',
          senderIdentityId: 'sender_1',
          campaignContent: { htmlContent: '<p>Hi {{firstName}}</p>', subject: 'Subject' }
        }
      });

      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        email: 'test@example.com',
        provider: { id: 'prov_1', status: 'ACTIVE', deletedAt: null, type: 'SES', credentials: 'mocked' }
      });

      mockEmailProvider.sendEmail.mockResolvedValue({ success: true, messageId: 'msg_1' });

      await worker.process(job);

      expect(mockTemplateEngine.compile).toHaveBeenCalledWith('<p>Hi {{firstName}}</p>');
      expect(mockTemplateEngine.render).toHaveBeenCalled();
      
      expect(mockEmailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          headers: expect.objectContaining({
            'List-Unsubscribe': expect.stringContaining('<http'),
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
          })
        })
      );
    });

    it('should correctly apply mixed-case final suppression check', async () => {
      const payload = {
        accountId: 'acc_1',
        campaignId: 'camp_1',
        campaignRecipientId: 'rec_1',
      };
      const job = { name: EmailJobActions.SEND_CAMPAIGN_EMAIL, data: payload, attemptsMade: 1, opts: {} } as any;

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: 'camp_1',
        accountId: 'acc_1',
        campaignContent: { htmlContent: '<p>Hi</p>', subject: 'Subject' }
      });

      (prisma.campaignRecipient.count as jest.Mock).mockResolvedValue(0);

      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        status: 'ACTIVE',
        verificationStatus: 'VERIFIED',
        purposes: ['SENDING']
      });

      (prisma.campaignRecipient.findUnique as jest.Mock).mockResolvedValue({
        id: 'rec_1', 
        contactId: 'con_1', 
        deliveryStatus: 'QUEUED',
        contact: { email: 'USER@EXAMPLE.COM' },
        campaign: {
          id: 'camp_1',
          senderIdentityId: 'sender_1',
          campaignContent: { htmlContent: '<p>Hi</p>', subject: 'Subject' }
        }
      });

      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        email: 'test@example.com',
        provider: { id: 'prov_1', status: 'ACTIVE', deletedAt: null, type: 'SES', credentials: 'mocked' }
      });

      mockSuppressionEngine.getWorkspaceSuppressions.mockResolvedValue(new Set(['user@example.com']));

      await worker.process(job);

      expect(mockEmailProvider.sendEmail).not.toHaveBeenCalled();
      expect(prisma.campaignRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec_1' },
          data: expect.objectContaining({
            deliveryStatus: 'SUPPRESSED'
          })
        })
      );
    });

    it('should resolve legacy tenant correctly in campaign-email worker', async () => {
      const { resolveTenantId } = require('@repo/database');
      (resolveTenantId as jest.Mock).mockResolvedValueOnce('work_canonical_1');
      
      const payload = {
        accountId: 'usr_legacy_1',
        campaignId: 'camp_1',
        campaignRecipientId: 'rec_1',
      };
      const job = { name: EmailJobActions.SEND_CAMPAIGN_EMAIL, data: payload, attemptsMade: 1, opts: {} } as any;

      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: 'camp_1',
        accountId: 'work_canonical_1',
        campaignContent: { htmlContent: '<p>Hi</p>', subject: 'Subject' }
      });

      (prisma.campaignRecipient.count as jest.Mock).mockResolvedValue(0);
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({ status: 'ACTIVE', verificationStatus: 'VERIFIED', purposes: ['SENDING'] });
      (prisma.campaignRecipient.findUnique as jest.Mock).mockResolvedValue({
        id: 'rec_1', 
        contactId: 'con_1', 
        deliveryStatus: 'QUEUED',
        contact: { email: 'user@example.com' },
        campaign: { id: 'camp_1', senderIdentityId: 'sender_1', campaignContent: { htmlContent: '<p>Hi</p>', subject: 'Subject' } }
      });
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        email: 'test@example.com',
        provider: { id: 'prov_1', status: 'ACTIVE', deletedAt: null, type: 'SES', credentials: 'mocked' }
      });
      mockEmailProvider.sendEmail.mockResolvedValue({ success: true, messageId: 'msg_1' });

      await worker.process(job);

      expect(resolveTenantId).toHaveBeenCalledWith(prisma, 'usr_legacy_1');
    });

    it('should throw on unknown/ambiguous tenant resolution failure in campaign-email worker', async () => {
      const { resolveTenantId } = require('@repo/database');
      (resolveTenantId as jest.Mock).mockRejectedValueOnce(new Error('Ambiguous legacy resolution.'));
      
      const payload = {
        accountId: 'usr_legacy_ambiguous',
        campaignId: 'camp_1',
        campaignRecipientId: 'rec_1',
      };
      const job = { name: EmailJobActions.SEND_CAMPAIGN_EMAIL, data: payload, attemptsMade: 1, opts: {} } as any;

      await expect(worker.process(job)).rejects.toThrow('Ambiguous legacy resolution.');
    });
  });
});
