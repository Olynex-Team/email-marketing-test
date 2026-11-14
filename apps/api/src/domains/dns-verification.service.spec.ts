import { Test, TestingModule } from '@nestjs/testing';
import { DnsVerificationService } from './dns-verification.service';
import { DnsResolverService } from './dns-resolver.service';
import { DomainsService } from './domains.service';
import { EmailProvidersService } from '../email-providers/email-providers.service';
import { Logger } from '@nestjs/common';
import { prisma as mockPrisma } from '@repo/database';

describe('DnsVerificationService', () => {
  let service: DnsVerificationService;
  let dnsResolver: DnsResolverService;
  let domainsService: DomainsService;
  let emailProvidersService: EmailProvidersService;

  const mockDomain = {
    id: 'domain_123',
    accountId: 'account_123',
    domain: 'example.com',
    providerId: 'provider_123',
    purposes: ['SENDING'],
    verificationToken: 'test-token-123',
    verificationStatus: 'PENDING',
    status: 'ACTIVE',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DnsVerificationService,
        {
          provide: DnsResolverService,
          useValue: {
            resolveTxt: jest.fn(),
            resolveCname: jest.fn(),
            resolveMx: jest.fn(),
          },
        },
        {
          provide: DomainsService,
          useValue: {
            getDomainWithToken: jest.fn(),
          },
        },
        {
          provide: EmailProvidersService,
          useValue: {
            getProviderInstance: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<DnsVerificationService>(DnsVerificationService);
    dnsResolver = module.get<DnsResolverService>(DnsResolverService);
    domainsService = module.get<DomainsService>(DomainsService);
    emailProvidersService = module.get<EmailProvidersService>(
      EmailProvidersService,
    );

    // Silence logger during tests
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  describe('scanDns', () => {
    it('should detect SPF and DMARC correctly', async () => {
      jest
        .spyOn(domainsService, 'getDomainWithToken')
        .mockResolvedValue({ ...mockDomain, providerId: null } as any);

      jest
        .spyOn(dnsResolver, 'resolveTxt')
        .mockImplementation(async (hostname) => {
          if (hostname === 'example.com') {
            return [['v=spf1 include:_spf.google.com ~all']];
          }
          if (hostname === '_dmarc.example.com') {
            return [['v=DMARC1; p=quarantine']];
          }
          return [];
        });

      if (!(mockPrisma as any).domainVerification) {
        (mockPrisma as any).domainVerification = { update: jest.fn() };
      }
      jest
        .spyOn((mockPrisma as any).domainVerification, 'update')
        .mockResolvedValue(mockDomain as any);

      const result = await service.scanDns('account_123', 'domain_123');

      expect(result.spf.status).toBe('DETECTED');
      expect(result.spf.records).toContain(
        'v=spf1 include:_spf.google.com ~all',
      );
      expect(result.dmarc.status).toBe('DETECTED');
      expect(result.dmarc.record).toBe('v=DMARC1; p=quarantine');
      expect(result.dmarc.policy).toBe('quarantine');
      expect(result.dnsRecords).toEqual([]);
      expect(dnsResolver.resolveTxt).toHaveBeenCalledWith('example.com');
      expect(dnsResolver.resolveTxt).toHaveBeenCalledWith('_dmarc.example.com');
    });

    it('should handle missing SPF and DMARC', async () => {
      jest
        .spyOn(domainsService, 'getDomainWithToken')
        .mockResolvedValue({ ...mockDomain, providerId: null } as any);

      jest.spyOn(dnsResolver, 'resolveTxt').mockImplementation(async () => {
        return [];
      });

      if (!(mockPrisma as any).domainVerification) {
        (mockPrisma as any).domainVerification = { update: jest.fn() };
      }
      jest
        .spyOn((mockPrisma as any).domainVerification, 'update')
        .mockResolvedValue(mockDomain as any);

      const result = await service.scanDns('account_123', 'domain_123');

      expect(result.spf.status).toBe('NOT_DETECTED');
      expect(result.dmarc.status).toBe('NOT_DETECTED');
    });

    it('should handle DNS resolution errors gracefully', async () => {
      jest
        .spyOn(domainsService, 'getDomainWithToken')
        .mockResolvedValue({ ...mockDomain, providerId: null } as any);

      jest
        .spyOn(dnsResolver, 'resolveTxt')
        .mockRejectedValue(new Error('DNS Timeout'));

      if (!(mockPrisma as any).domainVerification) {
        (mockPrisma as any).domainVerification = { update: jest.fn() };
      }
      jest
        .spyOn((mockPrisma as any).domainVerification, 'update')
        .mockResolvedValue(mockDomain as any);

      const result = await service.scanDns('account_123', 'domain_123');

      expect(result.spf.status).toBe('ERROR');
      expect(result.dmarc.status).toBe('ERROR');
    });

    it('should verify provider expected records (TXT, CNAME, MX)', async () => {
      jest
        .spyOn(domainsService, 'getDomainWithToken')
        .mockResolvedValue(mockDomain as any);

      const mockProvider = {
        getCapabilities: () => ({ supportsDkimGeneration: true }),
        getExpectedDnsRecords: jest.fn().mockResolvedValue([
          {
            type: 'TXT',
            hostname: 'test1.example.com',
            value: 'expected-txt',
            purpose: 'DKIM',
          },
          {
            type: 'CNAME',
            hostname: 'test2.example.com',
            value: 'target.com',
            purpose: 'DKIM',
          },
          {
            type: 'MX',
            hostname: 'example.com',
            value: 'mx.target.com',
            purpose: 'MAIL_FROM',
          },
          {
            type: 'TXT',
            hostname: 'missing.example.com',
            value: 'missing-txt',
            purpose: 'DKIM',
          },
          {
            type: 'TXT',
            hostname: 'invalid.example.com',
            value: 'invalid-txt',
            purpose: 'CUSTOM',
          },
        ]),
      };

      jest
        .spyOn(emailProvidersService, 'getProviderInstance')
        .mockResolvedValue(mockProvider as any);

      jest
        .spyOn(dnsResolver, 'resolveTxt')
        .mockImplementation(async (hostname) => {
          if (hostname === 'example.com' || hostname === '_dmarc.example.com')
            return [];
          if (hostname === 'test1.example.com') return [['expected-txt']];
          if (hostname === 'invalid.example.com') return [['wrong-txt']]; // Exists but incorrect (INVALID)
          if (hostname === 'missing.example.com') return []; // MISSING
          return [];
        });

      jest
        .spyOn(dnsResolver, 'resolveCname')
        .mockImplementation(async (hostname) => {
          if (hostname === 'test2.example.com') return ['target.com']; // VERIFIED
          return [];
        });

      jest
        .spyOn(dnsResolver, 'resolveMx')
        .mockImplementation(async (hostname) => {
          if (hostname === 'example.com')
            return [{ exchange: 'mx.target.com', priority: 10 }]; // VERIFIED
          return [];
        });

      if (!(mockPrisma as any).domainVerification) {
        (mockPrisma as any).domainVerification = { update: jest.fn() };
      }
      jest
        .spyOn((mockPrisma as any).domainVerification, 'update')
        .mockResolvedValue(mockDomain as any);

      const result = await service.scanDns('account_123', 'domain_123');

      expect(result.dnsRecords).toHaveLength(5);

      const txtRecord = result.dnsRecords.find(
        (r) => r.hostname === 'test1.example.com',
      );
      expect(txtRecord?.status).toBe('VERIFIED');

      const cnameRecord = result.dnsRecords.find(
        (r) => r.hostname === 'test2.example.com',
      );
      expect(cnameRecord?.status).toBe('VERIFIED');

      const mxRecord = result.dnsRecords.find((r) => r.type === 'MX');
      expect(mxRecord?.status).toBe('VERIFIED');

      const missingRecord = result.dnsRecords.find(
        (r) => r.hostname === 'missing.example.com',
      );
      expect(missingRecord?.status).toBe('MISSING');

      const invalidRecord = result.dnsRecords.find(
        (r) => r.hostname === 'invalid.example.com',
      );
      expect(invalidRecord?.status).toBe('INVALID');

      // Test PARTIAL aggregation (DKIM has VERIFIED and MISSING)
      expect(result.aggregateStatusByPurpose['DKIM']).toBe('PARTIAL');

      // Test VERIFIED aggregation (MAIL_FROM has only VERIFIED)
      expect(result.aggregateStatusByPurpose['MAIL_FROM']).toBe('VERIFIED');

      // Test INVALID aggregation (CUSTOM has only INVALID)
      expect(result.aggregateStatusByPurpose['CUSTOM']).toBe('INVALID');
    });

    it('matches SES priority-prefixed MX, quoted TXT, and parent-domain DMARC on subdomains', async () => {
      const mockSubdomain = {
        id: 'domain_sub',
        accountId: 'account_123',
        domain: 'mail.mockuphive.com',
        providerId: 'prov_ses',
        purposes: ['SENDING'],
        mailFromDomain: 'bounce.mail.mockuphive.com',
      };

      jest
        .spyOn(domainsService, 'getDomainWithToken')
        .mockResolvedValue(mockSubdomain as any);

      const mockProvider = {
        getCapabilities: () => ({ supportsDkimGeneration: true }),
        getExpectedDnsRecords: jest.fn().mockResolvedValue([
          {
            type: 'CNAME',
            hostname: 'tok._domainkey.mail.mockuphive.com',
            value: 'tok.dkim.amazonses.com',
            purpose: 'DKIM',
          },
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
        ]),
      };

      jest
        .spyOn(emailProvidersService, 'getProviderInstance')
        .mockResolvedValue(mockProvider as any);

      jest
        .spyOn(dnsResolver, 'resolveTxt')
        .mockImplementation(async (hostname) => {
          if (hostname === 'mail.mockuphive.com') {
            return [['v=spf1 include:amazonses.com ~all']];
          }
          if (hostname === '_dmarc.mail.mockuphive.com') return [];
          if (hostname === '_dmarc.mockuphive.com') {
            return [['v=DMARC1; p=none;']];
          }
          if (hostname === 'bounce.mail.mockuphive.com') {
            return [['v=spf1 include:amazonses.com ~all']];
          }
          return [];
        });

      jest
        .spyOn(dnsResolver, 'resolveCname')
        .mockResolvedValue(['TOK.dkim.amazonses.com.']);

      jest
        .spyOn(dnsResolver, 'resolveMx')
        .mockResolvedValue([
          { exchange: 'feedback-smtp.us-east-1.amazonses.com', priority: 10 },
        ]);

      if (!(mockPrisma as any).domainVerification) {
        (mockPrisma as any).domainVerification = { update: jest.fn() };
      }
      jest
        .spyOn((mockPrisma as any).domainVerification, 'update')
        .mockResolvedValue(mockSubdomain as any);

      const result = await service.scanDns('account_123', 'domain_sub');

      expect(mockProvider.getExpectedDnsRecords).toHaveBeenCalledWith(
        'mail.mockuphive.com',
        'bounce',
      );
      expect(result.spf.status).toBe('DETECTED');
      expect(result.dmarc.status).toBe('DETECTED');
      expect(result.dmarc.policy).toBe('none');
      expect(result.aggregateStatusByPurpose['DKIM']).toBe('VERIFIED');
      expect(result.aggregateStatusByPurpose['MAIL_FROM']).toBe('VERIFIED');
    });

    it('uses public API_URL hostname as fallback when TRACKING_CNAME_TARGET is unset and rejects localhost', async () => {
      const prevTarget = process.env.TRACKING_CNAME_TARGET;
      const prevApiUrl = process.env.API_URL;
      delete process.env.TRACKING_CNAME_TARGET;

      try {
        jest.spyOn(domainsService, 'getDomainWithToken').mockResolvedValue({
          id: 'domain_track',
          accountId: 'account_123',
          domain: 'track.mockuphive.com',
          providerId: null,
          purposes: ['TRACKING'],
        } as any);
        jest.spyOn(dnsResolver, 'resolveTxt').mockResolvedValue([]);
        jest
          .spyOn(dnsResolver, 'resolveCname')
          .mockResolvedValue(['api-marketing.olynex.space']);
        if (!(mockPrisma as any).domainVerification) {
          (mockPrisma as any).domainVerification = { update: jest.fn() };
        }
        jest
          .spyOn((mockPrisma as any).domainVerification, 'update')
          .mockResolvedValue({} as any);

        process.env.API_URL = 'https://api-marketing.olynex.space';
        const publicRes = await service.scanDns('account_123', 'domain_track');
        expect(publicRes.dnsRecords[0]).toMatchObject({
          type: 'CNAME',
          hostname: 'track.mockuphive.com',
          value: 'api-marketing.olynex.space',
          status: 'VERIFIED',
        });

        process.env.API_URL = 'http://localhost:4000';
        const localRes = await service.scanDns('account_123', 'domain_track');
        expect(localRes.dnsRecords[0]).toMatchObject({
          value: 'MISSING_TRACKING_CNAME_TARGET',
          status: 'ERROR',
          _isPlatformError: true,
        });
      } finally {
        if (prevTarget !== undefined) process.env.TRACKING_CNAME_TARGET = prevTarget;
        else delete process.env.TRACKING_CNAME_TARGET;
        if (prevApiUrl !== undefined) process.env.API_URL = prevApiUrl;
        else delete process.env.API_URL;
      }
    });
  });
});
