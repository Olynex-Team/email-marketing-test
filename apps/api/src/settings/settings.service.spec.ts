import { Test, TestingModule } from '@nestjs/testing';
import { SettingsService } from './settings.service';
import { prisma } from '@repo/database';
import { BadRequestException } from '@nestjs/common';
import { DomainsService } from '../domains/domains.service';

jest.mock('@repo/database', () => ({
  prisma: {
    accountSettings: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    settingsAuditLog: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    senderIdentity: {
      findFirst: jest.fn(),
    },
    emailProvider: {
      findFirst: jest.fn(),
    },
  },
}));

describe('SettingsService', () => {
  let service: SettingsService;

  const mockAccountId = 'acc_123';
  const mockUserId = 'usr_123';

  const mockSettings = {
    id: 'set_123',
    accountId: mockAccountId,
    accountName: 'Default Account',
    billingEmail: 'billing@example.com',
    organizationName: 'Acme Corp',
    logoUrl: null,
    websiteUrl: 'https://acme.com',
    supportEmail: 'support@acme.com',
    address: '123 Main St',
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'USA',
    industry: 'Technology',
    primaryColor: '#4f46e5',
    secondaryColor: '#06b6d4',
    faviconUrl: null,
    emailFooterText: '© 2026 Acme Corp',
    emailFooterHtml: null,
    showPoweredBy: true,
    timezone: 'UTC',
    language: 'en',
    dateFormat: 'YYYY_MM_DD',
    timeFormat: 'H24',
    currency: 'USD',
    notifyCampaignCompleted: true,
    notifyCampaignFailed: true,
    notifyImportFinished: true,
    notifyExportFinished: true,
    notifyAutomationFailed: true,
    notifyDomainVerification: true,
    notifySecurityAlerts: true,
    notificationEmail: 'alerts@acme.com',
    notificationChannel: 'EMAIL',
    trackOpens: true,
    trackClicks: true,
    trackReplies: false,
    trackBounces: true,
    trackComplaints: true,
    trackUnsubscribes: true,
    trackingDomainId: null,
    customTrackingDomain: null,
    twoFactorRequired: false,
    sessionTimeoutMinutes: 1440,
    passwordPolicy: 'STANDARD',
    allowedIpRanges: null,
    defaultSenderIdentityId: 'snd_123',
    defaultEmailProviderId: 'prv_123',
    defaultSendingDomain: 'acme.com',
    defaultDashboardView: 'OVERVIEW',
    defaultCampaignView: 'LIST',
    defaultPageSize: 10,
    allowMemberInvites: true,
    featureFlags: { enableAiAssistant: true },
    preferences: { theme: 'dark' },
    defaultSenderIdentity: {
      id: 'snd_123',
      name: 'Acme Info',
      email: 'info@acme.com',
      status: 'VERIFIED',
    },
    defaultEmailProvider: {
      id: 'prv_123',
      name: 'Production SES',
      type: 'AWS_SES',
      status: 'ACTIVE',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDomainsService = {
    checkSendingEligibility: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: DomainsService, useValue: mockDomainsService },
      ],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSettings', () => {
    it('should return existing account settings if found', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );

      const result = await service.getSettings(mockAccountId);

      expect(prisma.accountSettings.findUnique).toHaveBeenCalledWith({
        where: { accountId: mockAccountId },
        include: {
          defaultSenderIdentity: {
            select: { id: true, name: true, email: true, status: true },
          },
          defaultEmailProvider: {
            select: { id: true, name: true, type: true, status: true },
          },
        },
      });
      expect(result.organizationName).toBe('Acme Corp');
    });

    it('should auto-create and return default settings if not found', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.accountSettings.create as jest.Mock).mockResolvedValue(
        mockSettings,
      );

      const result = await service.getSettings(mockAccountId);

      expect(prisma.accountSettings.create).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('updateAccountInfo', () => {
    it('should update account name and billing email', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        accountName: 'Enterprise Account',
        billingEmail: 'billing@enterprise.com',
      });

      const result = await service.updateAccountInfo(
        mockAccountId,
        {
          accountName: 'Enterprise Account',
          billingEmail: 'billing@enterprise.com',
        },
        mockUserId,
      );

      expect(prisma.accountSettings.update).toHaveBeenCalled();
      expect(result.accountName).toBe('Enterprise Account');
      expect(prisma.settingsAuditLog.create).toHaveBeenCalled();
    });
  });

  describe('updateOrganization', () => {
    it('should update organization details', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        organizationName: 'Acme Global',
      });

      const result = await service.updateOrganization(
        mockAccountId,
        { organizationName: 'Acme Global' },
        mockUserId,
      );

      expect(result.organizationName).toBe('Acme Global');
      expect(prisma.settingsAuditLog.create).toHaveBeenCalled();
    });
  });

  describe('updateBranding', () => {
    it('should update branding colors and footer', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        primaryColor: '#10b981',
      });

      const result = await service.updateBranding(
        mockAccountId,
        { primaryColor: '#10b981' },
        mockUserId,
      );

      expect(result.primaryColor).toBe('#10b981');
      expect(prisma.settingsAuditLog.create).toHaveBeenCalled();
    });
  });

  describe('updateLocalization', () => {
    it('should update timezone and currency', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        timezone: 'America/New_York',
        currency: 'EUR',
      });

      const result = await service.updateLocalization(
        mockAccountId,
        {
          timezone: 'America/New_York',
          language: 'en',
          dateFormat: 'YYYY_MM_DD',
          timeFormat: 'H24',
          currency: 'EUR',
        },
        mockUserId,
      );

      expect(result.timezone).toBe('America/New_York');
      expect(result.currency).toBe('EUR');
    });
  });

  describe('updateNotifications', () => {
    it('should update notification channels and alerts', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        notificationChannel: 'BOTH',
      });

      const result = await service.updateNotifications(
        mockAccountId,
        { notificationChannel: 'BOTH' },
        mockUserId,
      );

      expect(result.notificationChannel).toBe('BOTH');
    });
  });

  describe('updateTracking', () => {
    it('should update tracking preferences', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        trackReplies: true,
      });

      const result = await service.updateTracking(
        mockAccountId,
        { trackReplies: true },
        mockUserId,
      );

      expect(result.trackReplies).toBe(true);
    });
  });

  describe('updateSecurity', () => {
    it('should update security settings', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        twoFactorRequired: true,
        passwordPolicy: 'STRICT',
      });

      const result = await service.updateSecurity(
        mockAccountId,
        { twoFactorRequired: true, passwordPolicy: 'STRICT' },
        mockUserId,
      );

      expect(result.twoFactorRequired).toBe(true);
    });
  });

  describe('updateDelivery', () => {
    it('should update delivery defaults when sender and provider are valid', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue({
        id: 'snd_123',
        accountId: mockAccountId,
        status: 'VERIFIED',
      });
      (prisma.emailProvider.findFirst as jest.Mock).mockResolvedValue({
        id: 'prv_123',
        accountId: mockAccountId,
        status: 'ACTIVE',
      });
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      mockDomainsService.checkSendingEligibility.mockResolvedValue({
        isEligible: true,
        hasRecord: true,
      });

      const result = await service.updateDelivery(
        mockAccountId,
        {
          defaultSenderIdentityId: 'snd_123',
          defaultEmailProviderId: 'prv_123',
          defaultSendingDomain: 'acme.com',
        },
        mockUserId,
      );

      expect(result).toBeDefined();
      expect(prisma.settingsAuditLog.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if defaultSenderIdentityId is not verified', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.updateDelivery(
          mockAccountId,
          { defaultSenderIdentityId: 'invalid_snd' },
          mockUserId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if defaultEmailProviderId is not active', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.emailProvider.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.updateDelivery(
          mockAccountId,
          { defaultEmailProviderId: 'invalid_prv' },
          mockUserId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept a valid verified sending domain', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      mockDomainsService.checkSendingEligibility.mockResolvedValue({
        isEligible: true,
        hasRecord: true,
      });

      const result = await service.updateDelivery(
        mockAccountId,
        { defaultSendingDomain: 'valid.com' },
        mockUserId,
      );

      expect(mockDomainsService.checkSendingEligibility).toHaveBeenCalledWith(
        mockAccountId,
        'valid.com',
      );
      expect(prisma.accountSettings.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ defaultSendingDomain: 'valid.com' }),
        }),
      );
      expect(result).toBeDefined();
    });

    it('should throw BadRequestException for an unverified sending domain', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      mockDomainsService.checkSendingEligibility.mockResolvedValue({
        isEligible: false,
        hasRecord: true,
        reason: 'Domain not verified',
      });

      await expect(
        service.updateDelivery(
          mockAccountId,
          { defaultSendingDomain: 'invalid.com' },
          mockUserId,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(mockDomainsService.checkSendingEligibility).toHaveBeenCalledWith(
        mockAccountId,
        'invalid.com',
      );
    });

    it('should accept clearing the default sending domain when null is passed', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue(
        mockSettings,
      );

      await service.updateDelivery(
        mockAccountId,
        { defaultSendingDomain: null },
        mockUserId,
      );

      expect(prisma.accountSettings.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ defaultSendingDomain: null }),
        }),
      );
      expect(mockDomainsService.checkSendingEligibility).not.toHaveBeenCalled();
    });

    it('should preserve existing sending domain when omitted', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue(
        mockSettings,
      );

      await service.updateDelivery(mockAccountId, {}, mockUserId);

      expect(prisma.accountSettings.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({
            defaultSendingDomain: expect.anything(),
          }),
        }),
      );
      expect(mockDomainsService.checkSendingEligibility).not.toHaveBeenCalled();
    });
  });

  describe('updateTeam', () => {
    it('should update team view defaults', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        defaultDashboardView: 'CAMPAIGNS',
        defaultPageSize: 25,
      });

      const result = await service.updateTeam(
        mockAccountId,
        { defaultDashboardView: 'CAMPAIGNS', defaultPageSize: 25 },
        mockUserId,
      );

      expect(result.defaultDashboardView).toBe('CAMPAIGNS');
      expect(result.defaultPageSize).toBe(25);
    });
  });

  describe('updateFeatureFlags', () => {
    it('should update feature flags', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        featureFlags: { enableCustomDomains: true },
      });

      const result = await service.updateFeatureFlags(
        mockAccountId,
        { featureFlags: { enableCustomDomains: true } },
        mockUserId,
      );

      expect(result.featureFlags).toEqual({ enableCustomDomains: true });
    });
  });

  describe('updatePreferences', () => {
    it('should update UI preferences', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.accountSettings.update as jest.Mock).mockResolvedValue({
        ...mockSettings,
        preferences: { sidebarCollapsed: true },
      });

      const result = await service.updatePreferences(
        mockAccountId,
        { preferences: { sidebarCollapsed: true } },
        mockUserId,
      );

      expect(result.preferences).toEqual({ sidebarCollapsed: true });
    });
  });

  describe('getAuditLogs', () => {
    it('should retrieve audit logs for the account', async () => {
      (prisma.settingsAuditLog.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'log_1',
          accountId: mockAccountId,
          section: 'ORGANIZATION',
          action: 'UPDATE',
        },
      ]);

      const result = await service.getAuditLogs(mockAccountId);

      expect(result.length).toBe(1);
      expect(prisma.settingsAuditLog.findMany).toHaveBeenCalledWith({
        where: { accountId: mockAccountId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });
  });

  describe('clearInvalidDefaults', () => {
    it('should clear invalid default sender and provider references if deleted', async () => {
      (prisma.accountSettings.findUnique as jest.Mock).mockResolvedValue(
        mockSettings,
      );
      (prisma.senderIdentity.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.emailProvider.findFirst as jest.Mock).mockResolvedValue(null);

      await service.clearInvalidDefaults(mockAccountId);

      expect(prisma.accountSettings.update).toHaveBeenCalledWith({
        where: { accountId: mockAccountId },
        data: {
          defaultSenderIdentityId: null,
          defaultEmailProviderId: null,
        },
      });
    });
  });
});
