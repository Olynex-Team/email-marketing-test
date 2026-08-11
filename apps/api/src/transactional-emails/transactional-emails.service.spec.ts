import { Test, TestingModule } from '@nestjs/testing';
import { TransactionalEmailsService } from './transactional-emails.service';
import { DomainsService } from '../domains/domains.service';
import { SenderIdentitiesService } from '../sender-identities/sender-identities.service';
import { getQueueToken } from '@nestjs/bullmq';
import { EMAIL_QUEUE_NAME } from '@repo/queue';
import { BadRequestException } from '@nestjs/common';

// Mock prisma
jest.mock('@repo/database', () => ({
  prisma: {
    transactionalEmail: {
      create: jest.fn().mockResolvedValue({ id: 'tx_123', status: 'QUEUED' }),
      update: jest.fn(),
    },
  },
}));

describe('TransactionalEmailsService', () => {
  let service: TransactionalEmailsService;
  let domainsService: jest.Mocked<DomainsService>;
  let senderIdentitiesService: jest.Mocked<SenderIdentitiesService>;
  let emailQueue: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionalEmailsService,
        {
          provide: DomainsService,
          useValue: {
            checkSendingEligibility: jest.fn(),
          },
        },
        {
          provide: SenderIdentitiesService,
          useValue: {
            findByEmail: jest.fn(),
          },
        },
        {
          provide: getQueueToken(EMAIL_QUEUE_NAME),
          useValue: {
            add: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionalEmailsService>(
      TransactionalEmailsService,
    );
    domainsService = module.get(DomainsService);
    senderIdentitiesService = module.get(SenderIdentitiesService);
    emailQueue = module.get(getQueueToken(EMAIL_QUEUE_NAME));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendEmail', () => {
    const accountId = 'acc_123';
    const dto = {
      from: 'hello@example.com',
      to: 'customer@example.com',
      subject: 'Test Email',
      html: '<p>Test</p>',
    };

    it('should throw if domain is unverified', async () => {
      domainsService.checkSendingEligibility.mockResolvedValue({
        hasRecord: false,
        isEligible: false,
        reason: 'Missing ownership record',
      });

      await expect(service.sendEmail(accountId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw if domain is verified but not eligible (DKIM incomplete)', async () => {
      domainsService.checkSendingEligibility.mockResolvedValue({
        hasRecord: true,
        isEligible: false,
        reason: 'DKIM not verified',
      });

      await expect(service.sendEmail(accountId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw if sender identity is not found', async () => {
      domainsService.checkSendingEligibility.mockResolvedValue({
        hasRecord: true,
        isEligible: true,
      });
      senderIdentitiesService.findByEmail.mockResolvedValue(null);

      await expect(service.sendEmail(accountId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw if sender identity is found but unverified', async () => {
      domainsService.checkSendingEligibility.mockResolvedValue({
        hasRecord: true,
        isEligible: true,
      });
      senderIdentitiesService.findByEmail.mockResolvedValue({
        status: 'PENDING',
      } as any);

      await expect(service.sendEmail(accountId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should queue the email and return success if fully eligible', async () => {
      domainsService.checkSendingEligibility.mockResolvedValue({
        hasRecord: true,
        isEligible: true,
      });
      senderIdentitiesService.findByEmail.mockResolvedValue({
        id: 'sender_123',
        status: 'VERIFIED',
        providerId: 'provider_123',
      } as any);

      const result = await service.sendEmail(accountId, dto);

      expect(result.success).toBe(true);
      expect(result.data.status).toBe('QUEUED');
      expect(result.data.messageId).toBeDefined();
      expect(emailQueue.add).toHaveBeenCalled();
    });
  });
});
