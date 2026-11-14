import { Test, TestingModule } from '@nestjs/testing';
import { DomainsService } from './domains.service';
import { EmailProvidersService } from '../email-providers/email-providers.service';
import { prisma } from '@repo/database';
import { BadRequestException, NotFoundException } from '@nestjs/common';

// Mock Prisma
jest.mock('@repo/database', () => ({
  prisma: {
    domainVerification: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    accountSettings: {
      updateMany: jest.fn(),
    },
  },
  DomainStatus: { ACTIVE: 'ACTIVE', SUSPENDED: 'SUSPENDED' },
  DomainVerificationStatus: { VERIFIED: 'VERIFIED', PENDING: 'PENDING' },
}));

describe('DomainsService - Phase 8 DNS Hardening', () => {
  let service: DomainsService;
  let emailProvidersService: jest.Mocked<EmailProvidersService>;

  beforeEach(async () => {
    const mockEmailProvidersService = {
      getProviderInstance: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DomainsService,
        {
          provide: EmailProvidersService,
          useValue: mockEmailProvidersService,
        },
      ],
    }).compile();

    service = module.get<DomainsService>(DomainsService);
    emailProvidersService = module.get(EmailProvidersService) as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('updateDomain - Provider Change Handling', () => {
    it('preserves DNS records when provider does not change', async () => {
      const mockDomain = {
        id: 'd1',
        accountId: 'a1',
        providerId: 'prov1',
        dnsRecords: [{ purpose: 'DKIM' }],
      };
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue(
        mockDomain,
      );
      (prisma.domainVerification.update as jest.Mock).mockResolvedValue(
        mockDomain,
      );

      await service.updateDomain('a1', 'd1', { providerId: 'prov1' });

      expect(prisma.domainVerification.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dnsRecords: undefined, // no change to dnsRecords
          }),
        }),
      );
    });

    it('clears provider DNS but preserves tracking when provider changes', async () => {
      const mockDomain = {
        id: 'd1',
        accountId: 'a1',
        providerId: 'prov1',
        dnsRecords: [{ purpose: 'DKIM' }, { purpose: 'TRACKING' }],
      };
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue(
        mockDomain,
      );
      (prisma.domainVerification.update as jest.Mock).mockResolvedValue(
        mockDomain,
      );

      await service.updateDomain('a1', 'd1', { providerId: 'prov2' });

      expect(prisma.domainVerification.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dnsRecords: [{ purpose: 'TRACKING' }],
          }),
        }),
      );
    });

    it('clears provider DNS when provider is set to null', async () => {
      const mockDomain = {
        id: 'd1',
        accountId: 'a1',
        providerId: 'prov1',
        dnsRecords: [{ purpose: 'DKIM' }, { purpose: 'TRACKING' }],
      };
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue(
        mockDomain,
      );
      (prisma.domainVerification.update as jest.Mock).mockResolvedValue(
        mockDomain,
      );

      await service.updateDomain('a1', 'd1', { providerId: null });

      expect(prisma.domainVerification.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dnsRecords: [{ purpose: 'TRACKING' }],
          }),
        }),
      );
    });
  });

  describe('checkSendingEligibility', () => {
    const baseRecord = {
      accountId: 'a1',
      domain: 'test.com',
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      purposes: ['SENDING'],
      deletedAt: null,
    };

    it('allows sending for ownership verified domain with SMTP (no DKIM requirement)', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'smtp-prov',
        dnsRecords: [],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: false }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(true);
    });

    it('rejects sending for DKIM-capable provider if no DKIM records exist', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'ses-prov',
        dnsRecords: [{ purpose: 'TRACKING', status: 'VERIFIED' }],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: true }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(false);
      expect(result.reason).toBe('DKIM verification is incomplete');
    });

    it('allows sending for DKIM-capable provider if all DKIM records are VERIFIED', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'ses-prov',
        dnsRecords: [
          { purpose: 'DKIM', status: 'VERIFIED' },
          { purpose: 'DKIM', status: 'VERIFIED' },
        ],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: true }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(true);
    });

    it('rejects sending if any DKIM record is missing or invalid', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'ses-prov',
        dnsRecords: [
          { purpose: 'DKIM', status: 'VERIFIED' },
          { purpose: 'DKIM', status: 'MISSING' },
        ],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: true }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(false);
      expect(result.reason).toBe('DKIM verification is incomplete');
    });

    it('rejects sending if any required provider record is not verified', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'some-prov',
        dnsRecords: [{ purpose: 'CUSTOM', required: true, status: 'MISSING' }],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: false }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(false);
      expect(result.reason).toBe(
        'Required provider DNS records have not been verified',
      );
    });

    it('allows sending when SPF is missing (informational only)', async () => {
      // SPF is not stored in dnsRecords, but this test proves that missing it does not block eligibility
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        ...baseRecord,
        providerId: 'smtp-prov',
        dnsRecords: [],
      });

      emailProvidersService.getProviderInstance.mockResolvedValue({
        getCapabilities: () => ({ supportsDkimGeneration: false }),
      } as any);

      const result = await service.checkSendingEligibility('a1', 'test.com');
      expect(result.isEligible).toBe(true);
    });
  });

  describe('configureMailFrom', () => {
    it('defaults to "bounce", unwraps provider object response, and preserves DKIM records', async () => {
      const existingDkim = {
        type: 'CNAME',
        hostname: 'tok._domainkey.mail.mockuphive.com',
        value: 'tok.dkim.amazonses.com',
        purpose: 'DKIM',
        status: 'VERIFIED',
      };
      const oldMailFrom = {
        type: 'MX',
        hostname: 'mail.mail.mockuphive.com',
        value: '10 feedback-smtp.us-east-1.amazonses.com',
        purpose: 'MAIL_FROM',
      };
      const newMailFromRecords = [
        {
          type: 'MX',
          hostname: 'bounce.mail.mockuphive.com',
          value: '10 feedback-smtp.us-east-1.amazonses.com',
          purpose: 'MAIL_FROM',
        },
        {
          type: 'TXT',
          hostname: 'bounce.mail.mockuphive.com',
          value: '"v=spf1 include:amazonses.com ~all"',
          purpose: 'MAIL_FROM',
        },
      ];

      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        id: 'd1',
        accountId: 'a1',
        domain: 'mail.mockuphive.com',
        providerId: 'prov1',
        verificationToken: 'secret-tok',
        dnsRecords: [existingDkim, oldMailFrom],
      });

      const mockProvider = {
        configureMailFrom: jest.fn().mockResolvedValue({
          success: true,
          mailFromDomain: 'bounce.mail.mockuphive.com',
          records: newMailFromRecords,
        }),
      };
      emailProvidersService.getProviderInstance.mockResolvedValue(
        mockProvider as any,
      );

      (prisma.domainVerification.update as jest.Mock).mockImplementation(
        async ({ data }) => ({
          id: 'd1',
          domain: 'mail.mockuphive.com',
          verificationToken: 'secret-tok',
          ...data,
        }),
      );

      const res = await service.configureMailFrom('a1', 'd1');

      expect(mockProvider.configureMailFrom).toHaveBeenCalledWith(
        'mail.mockuphive.com',
        'bounce',
      );
      expect(prisma.domainVerification.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: {
          mailFromDomain: 'bounce.mail.mockuphive.com',
          mailFromStatus: 'PENDING',
          dnsRecords: [existingDkim, ...newMailFromRecords],
        },
      });
      expect(res.mailFromRecords).toHaveLength(2);
      expect((res as any).verificationToken).toBeUndefined();
    });

    it('throws BadRequestException when provider MAIL FROM configuration fails', async () => {
      (prisma.domainVerification.findFirst as jest.Mock).mockResolvedValue({
        id: 'd1',
        accountId: 'a1',
        domain: 'mail.mockuphive.com',
        providerId: 'prov1',
        dnsRecords: [],
      });

      const mockProvider = {
        configureMailFrom: jest.fn().mockResolvedValue({
          success: false,
          error: 'SES MAIL FROM rejected',
        }),
      };
      emailProvidersService.getProviderInstance.mockResolvedValue(
        mockProvider as any,
      );

      await expect(
        service.configureMailFrom('a1', 'd1', 'bounce.mail.mockuphive.com'),
      ).rejects.toThrow(BadRequestException);
      expect(mockProvider.configureMailFrom).toHaveBeenCalledWith(
        'mail.mockuphive.com',
        'bounce',
      );
    });
  });
});
