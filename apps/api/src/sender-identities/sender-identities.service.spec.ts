import { Test, TestingModule } from '@nestjs/testing';
import { SenderIdentitiesService } from './sender-identities.service';
import { prisma } from '@repo/database';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { EmailProviderFactory, encryptCredentials } from '@repo/email';
import { DomainsService } from '../domains/domains.service';

// Mock prisma
jest.mock('@repo/database', () => ({
  prisma: {
    senderIdentity: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    emailProvider: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(prisma)),
  },
}));

describe('SenderIdentitiesService', () => {
  let service: SenderIdentitiesService;

  const mockAccountId = 'acc-123';
  const mockProviderId = 'prov-123';
  const mockSenderId = 'sender-123';

  const mockActiveProvider = {
    id: mockProviderId,
    accountId: mockAccountId,
    name: 'Primary SES',
    type: 'AWS_SES',
    status: 'ACTIVE',
    credentials: encryptCredentials({
      region: 'us-east-1',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'secret',
    }),
    deletedAt: null,
  };

  const mockDomainsService = {
    checkSendingEligibility: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SenderIdentitiesService,
        { provide: DomainsService, useValue: mockDomainsService },
      ],
    }).compile();

    service = module.get<SenderIdentitiesService>(SenderIdentitiesService);
  });

  describe('create', () => {
    it('should throw ConflictException if email already exists in account', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: 'existing-1',
        email: 'hello@olynex.com',
      });

      await expect(
        service.create(mockAccountId, {
          name: 'Support',
          email: 'hello@olynex.com',
          providerId: mockProviderId,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException if provider does not exist or is inactive', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.emailProvider.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.create(mockAccountId, {
          name: 'Support',
          email: 'support@olynex.com',
          providerId: mockProviderId,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create sender identity and omit verificationToken in response', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.emailProvider.findFirst as jest.Mock).mockResolvedValue(
        mockActiveProvider,
      );
      (prisma.senderIdentity.count as jest.Mock).mockResolvedValue(0);
      mockDomainsService.checkSendingEligibility.mockResolvedValue({
        isEligible: true,
        hasRecord: true,
      });

      const createdRecord = {
        id: mockSenderId,
        accountId: mockAccountId,
        providerId: mockProviderId,
        name: 'Olynex Support',
        email: 'support@olynex.com',
        replyTo: 'reply@olynex.com',
        isDefault: true,
        status: 'VERIFIED',
        verifiedAt: new Date(),
        verificationToken: 'sensitive-secret-token-123',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        provider: {
          id: mockProviderId,
          name: 'Primary SES',
          type: 'AWS_SES',
          status: 'ACTIVE',
        },
      };

      (prisma.senderIdentity.create as jest.Mock).mockResolvedValue(
        createdRecord,
      );

      // Mock EmailProviderFactory verifySenderIdentity
      const mockProviderInstance = {
        verifySenderIdentity: jest.fn().mockResolvedValue({
          success: true,
          status: 'VERIFIED',
          message: 'Verified',
        }),
      };
      jest
        .spyOn(EmailProviderFactory, 'create')
        .mockReturnValue(mockProviderInstance as any);

      const result = await service.create(mockAccountId, {
        name: 'Olynex Support',
        email: 'support@olynex.com',
        replyTo: 'reply@olynex.com',
        providerId: mockProviderId,
      });

      expect(result.id).toBe(mockSenderId);
      expect(result.email).toBe('support@olynex.com');
      expect((result as any).verificationToken).toBeUndefined();
    });
  });

  describe('setDefault', () => {
    it('should throw BadRequestException if sender is not verified', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: mockSenderId,
        accountId: mockAccountId,
        status: 'PENDING',
        deletedAt: null,
      });

      await expect(
        service.setDefault(mockAccountId, mockSenderId),
      ).rejects.toThrow(BadRequestException);
    });

    it('should set default sender when status is VERIFIED', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: mockSenderId,
        accountId: mockAccountId,
        status: 'VERIFIED',
        deletedAt: null,
      });

      (prisma.senderIdentity.update as jest.Mock).mockResolvedValue({
        id: mockSenderId,
        accountId: mockAccountId,
        isDefault: true,
        status: 'VERIFIED',
        verificationToken: 'token',
      });

      const result = await service.setDefault(mockAccountId, mockSenderId);
      expect(result.isDefault).toBe(true);
      expect((result as any).verificationToken).toBeUndefined();
    });
  });

  describe('test', () => {
    it('should reject test send if sender is not VERIFIED', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: mockSenderId,
        accountId: mockAccountId,
        status: 'PENDING',
        deletedAt: null,
      });

      await expect(
        service.test(mockAccountId, mockSenderId, {
          testEmail: 'inbox@test.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should send test email when sender is VERIFIED and provider is ACTIVE', async () => {
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: mockSenderId,
        accountId: mockAccountId,
        name: 'Marketing',
        email: 'news@olynex.com',
        replyTo: 'help@olynex.com',
        status: 'VERIFIED',
        deletedAt: null,
        provider: mockActiveProvider,
      });

      const mockProviderInstance = {
        sendEmail: jest.fn().mockResolvedValue({
          success: true,
          messageId: 'msg-test-123',
        }),
      };
      jest
        .spyOn(EmailProviderFactory, 'create')
        .mockReturnValue(mockProviderInstance as any);

      const result = await service.test(mockAccountId, mockSenderId, {
        testEmail: 'inbox@test.com',
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('msg-test-123');
      expect(mockProviderInstance.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: '"Marketing" <news@olynex.com>',
          replyTo: 'help@olynex.com',
          to: 'inbox@test.com',
        }),
      );
    });
  });
});
