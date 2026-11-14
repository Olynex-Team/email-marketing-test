import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { prisma } from '@repo/database';
import type {
  UpdateAccountInfoDto,
  UpdateOrganizationSettingsDto,
  UpdateBrandingSettingsDto,
  UpdateLocalizationSettingsDto,
  UpdateNotificationSettingsDto,
  UpdateTrackingSettingsDto,
  UpdateSecuritySettingsDto,
  UpdateDeliverySettingsDto,
  UpdateTeamSettingsDto,
  UpdateFeatureFlagsDto,
  UpdatePreferencesDto,
  AccountSettingsResponse,
} from './dto/settings.dto';

import { DomainsService } from '../domains/domains.service';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly domainsService: DomainsService) {}

  /**
   * Retrieves account settings, automatically creating default settings if none exist.
   */
  async getSettings(accountId: string): Promise<AccountSettingsResponse> {
    let settings = await prisma.accountSettings.findUnique({
      where: { accountId },
      include: {
        defaultSenderIdentity: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
          },
        },
        defaultEmailProvider: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
      },
    });

    if (!settings) {
      settings = await prisma.accountSettings.create({
        data: {
          accountId,
          accountName: 'Default Account',
          organizationName: 'My Organization',
          timezone: 'UTC',
          language: 'en',
          dateFormat: 'YYYY_MM_DD',
          timeFormat: 'H24',
          currency: 'USD',
          notificationChannel: 'EMAIL',
          passwordPolicy: 'STANDARD',
          defaultDashboardView: 'OVERVIEW',
          defaultCampaignView: 'LIST',
          defaultPageSize: 10,
          featureFlags: {},
          preferences: {},
        },
        include: {
          defaultSenderIdentity: {
            select: {
              id: true,
              name: true,
              email: true,
              status: true,
            },
          },
          defaultEmailProvider: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
            },
          },
        },
      });

      this.logger.log(`Initialized default settings for account ${accountId}`);
    }

    return settings as unknown as AccountSettingsResponse;
  }

  /**
   * Records a settings audit log entry
   */
  private async recordAuditLog(
    accountId: string,
    section: string,
    action: string,
    previousValue: any,
    newValue: any,
    changedBy?: string,
    ipAddress?: string,
  ) {
    try {
      await prisma.settingsAuditLog.create({
        data: {
          accountId,
          section,
          action,
          previousValue,
          newValue,
          changedBy,
          ipAddress,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to record settings audit log: ${error}`);
    }
  }

  /**
   * Update Account identity & billing info
   */
  async updateAccountInfo(
    accountId: string,
    dto: UpdateAccountInfoDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.accountName !== undefined && { accountName: dto.accountName }),
        ...(dto.billingEmail !== undefined && {
          billingEmail: dto.billingEmail || null,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'ACCOUNT_INFO',
      'UPDATE',
      { accountName: current.accountName, billingEmail: current.billingEmail },
      { accountName: updated.accountName, billingEmail: updated.billingEmail },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Organization settings
   */
  async updateOrganization(
    accountId: string,
    dto: UpdateOrganizationSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        organizationName: dto.organizationName,
        logoUrl: dto.logoUrl || null,
        websiteUrl: dto.websiteUrl || null,
        supportEmail: dto.supportEmail || null,
        address: dto.address || null,
        city: dto.city || null,
        state: dto.state || null,
        postalCode: dto.postalCode || null,
        country: dto.country || null,
        industry: dto.industry || null,
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'ORGANIZATION',
      'UPDATE',
      {
        organizationName: current.organizationName,
        websiteUrl: current.websiteUrl,
        supportEmail: current.supportEmail,
      },
      {
        organizationName: updated.organizationName,
        websiteUrl: updated.websiteUrl,
        supportEmail: updated.supportEmail,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Branding settings
   */
  async updateBranding(
    accountId: string,
    dto: UpdateBrandingSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.primaryColor !== undefined && {
          primaryColor: dto.primaryColor,
        }),
        ...(dto.secondaryColor !== undefined && {
          secondaryColor: dto.secondaryColor,
        }),
        ...(dto.faviconUrl !== undefined && {
          faviconUrl: dto.faviconUrl || null,
        }),
        ...(dto.emailFooterText !== undefined && {
          emailFooterText: dto.emailFooterText || null,
        }),
        ...(dto.emailFooterHtml !== undefined && {
          emailFooterHtml: dto.emailFooterHtml || null,
        }),
        ...(dto.showPoweredBy !== undefined && {
          showPoweredBy: dto.showPoweredBy,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'BRANDING',
      'UPDATE',
      {
        primaryColor: current.primaryColor,
        secondaryColor: current.secondaryColor,
        showPoweredBy: current.showPoweredBy,
      },
      {
        primaryColor: updated.primaryColor,
        secondaryColor: updated.secondaryColor,
        showPoweredBy: updated.showPoweredBy,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Localization settings
   */
  async updateLocalization(
    accountId: string,
    dto: UpdateLocalizationSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        timezone: dto.timezone,
        language: dto.language,
        dateFormat: dto.dateFormat,
        timeFormat: dto.timeFormat,
        currency: dto.currency,
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'LOCALIZATION',
      'UPDATE',
      {
        timezone: current.timezone,
        language: current.language,
        currency: current.currency,
      },
      {
        timezone: updated.timezone,
        language: updated.language,
        currency: updated.currency,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Notification preferences
   */
  async updateNotifications(
    accountId: string,
    dto: UpdateNotificationSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.notifyCampaignCompleted !== undefined && {
          notifyCampaignCompleted: dto.notifyCampaignCompleted,
        }),
        ...(dto.notifyCampaignFailed !== undefined && {
          notifyCampaignFailed: dto.notifyCampaignFailed,
        }),
        ...(dto.notifyImportFinished !== undefined && {
          notifyImportFinished: dto.notifyImportFinished,
        }),
        ...(dto.notifyExportFinished !== undefined && {
          notifyExportFinished: dto.notifyExportFinished,
        }),
        ...(dto.notifyAutomationFailed !== undefined && {
          notifyAutomationFailed: dto.notifyAutomationFailed,
        }),
        ...(dto.notifyDomainVerification !== undefined && {
          notifyDomainVerification: dto.notifyDomainVerification,
        }),
        ...(dto.notifySecurityAlerts !== undefined && {
          notifySecurityAlerts: dto.notifySecurityAlerts,
        }),
        ...(dto.notificationEmail !== undefined && {
          notificationEmail: dto.notificationEmail || null,
        }),
        ...(dto.notificationChannel !== undefined && {
          notificationChannel: dto.notificationChannel,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'NOTIFICATIONS',
      'UPDATE',
      {
        notificationEmail: current.notificationEmail,
        notificationChannel: current.notificationChannel,
      },
      {
        notificationEmail: updated.notificationEmail,
        notificationChannel: updated.notificationChannel,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Tracking preferences
   */
  async updateTracking(
    accountId: string,
    dto: UpdateTrackingSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    if (dto.customTrackingDomain !== undefined) {
      throw new BadRequestException(
        'customTrackingDomain cannot be mutated directly',
      );
    }

    let computedCustomTrackingDomain: string | null | undefined = undefined;

    if (dto.trackingDomainId !== undefined) {
      if (dto.trackingDomainId === null) {
        computedCustomTrackingDomain = null;
      } else {
        const eligibility = await this.domainsService.checkTrackingEligibility(
          accountId,
          dto.trackingDomainId,
        );
        if (!eligibility.isEligible) {
          throw new BadRequestException(
            `Selected tracking domain is not eligible: ${eligibility.reason}`,
          );
        }

        const domainRecord = await prisma.domainVerification.findUnique({
          where: { id: dto.trackingDomainId },
        });

        computedCustomTrackingDomain = `https://${domainRecord!.domain}`;
      }
    }

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.trackOpens !== undefined && { trackOpens: dto.trackOpens }),
        ...(dto.trackClicks !== undefined && { trackClicks: dto.trackClicks }),
        ...(dto.trackReplies !== undefined && {
          trackReplies: dto.trackReplies,
        }),
        ...(dto.trackBounces !== undefined && {
          trackBounces: dto.trackBounces,
        }),
        ...(dto.trackComplaints !== undefined && {
          trackComplaints: dto.trackComplaints,
        }),
        ...(dto.trackUnsubscribes !== undefined && {
          trackUnsubscribes: dto.trackUnsubscribes,
        }),
        ...(dto.trackingDomainId !== undefined && {
          trackingDomainId: dto.trackingDomainId || null,
        }),
        ...(computedCustomTrackingDomain !== undefined && {
          customTrackingDomain: computedCustomTrackingDomain,
        }),
        ...(dto.reactivateSuppressedContactsOnOptIn !== undefined && {
          reactivateSuppressedContactsOnOptIn:
            dto.reactivateSuppressedContactsOnOptIn,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'TRACKING',
      'UPDATE',
      {
        trackOpens: current.trackOpens,
        trackClicks: current.trackClicks,
        trackingDomainId: current.trackingDomainId,
      },
      {
        trackOpens: updated.trackOpens,
        trackClicks: updated.trackClicks,
        trackingDomainId: updated.trackingDomainId,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Security settings
   */
  async updateSecurity(
    accountId: string,
    dto: UpdateSecuritySettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.twoFactorRequired !== undefined && {
          twoFactorRequired: dto.twoFactorRequired,
        }),
        ...(dto.sessionTimeoutMinutes !== undefined && {
          sessionTimeoutMinutes: dto.sessionTimeoutMinutes,
        }),
        ...(dto.passwordPolicy !== undefined && {
          passwordPolicy: dto.passwordPolicy,
        }),
        ...(dto.allowedIpRanges !== undefined && {
          allowedIpRanges: dto.allowedIpRanges || null,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'SECURITY',
      'UPDATE',
      {
        twoFactorRequired: current.twoFactorRequired,
        sessionTimeoutMinutes: current.sessionTimeoutMinutes,
        passwordPolicy: current.passwordPolicy,
      },
      {
        twoFactorRequired: updated.twoFactorRequired,
        sessionTimeoutMinutes: updated.sessionTimeoutMinutes,
        passwordPolicy: updated.passwordPolicy,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Delivery defaults (Default Sender Identity, Default Provider, Default Sending Domain)
   */
  async updateDelivery(
    accountId: string,
    dto: UpdateDeliverySettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    // Validate Sender Identity if specified
    if (dto.defaultSenderIdentityId) {
      const sender = await prisma.senderIdentity.findFirst({
        where: {
          id: dto.defaultSenderIdentityId,
          accountId,
          deletedAt: null,
          status: 'VERIFIED',
        },
      });

      if (!sender) {
        throw new BadRequestException(
          'Selected default sender identity not found, is not verified, or does not belong to this account.',
        );
      }
    }

    // Validate Email Provider if specified
    if (dto.defaultEmailProviderId) {
      const provider = await prisma.emailProvider.findFirst({
        where: {
          id: dto.defaultEmailProviderId,
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
      });

      if (!provider) {
        throw new BadRequestException(
          'Selected default email provider not found, is not active, or does not belong to this account.',
        );
      }
    }
    // Validate Sending Domain if specified
    let finalDefaultSendingDomain =
      dto.defaultSendingDomain !== undefined
        ? dto.defaultSendingDomain
        : current.defaultSendingDomain;

    if (
      dto.defaultSendingDomain !== undefined &&
      dto.defaultSendingDomain !== null &&
      dto.defaultSendingDomain.trim() !== ''
    ) {
      const normalizedDomain = dto.defaultSendingDomain.trim().toLowerCase();
      const eligibility = await this.domainsService.checkSendingEligibility(
        accountId,
        normalizedDomain,
      );

      if (!eligibility.isEligible) {
        throw new BadRequestException(
          `The default sending domain is not authorized for sending: ${eligibility.reason || 'Verification missing'}`,
        );
      }
      finalDefaultSendingDomain = normalizedDomain;
    } else if (
      dto.defaultSendingDomain === '' ||
      dto.defaultSendingDomain === null
    ) {
      finalDefaultSendingDomain = null;
    }

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.defaultSenderIdentityId !== undefined && {
          defaultSenderIdentityId: dto.defaultSenderIdentityId || null,
        }),
        ...(dto.defaultEmailProviderId !== undefined && {
          defaultEmailProviderId: dto.defaultEmailProviderId || null,
        }),
        ...(dto.defaultSendingDomain !== undefined && {
          defaultSendingDomain: finalDefaultSendingDomain,
        }),
        ...(dto.warmupEnabled !== undefined && {
          warmupEnabled: dto.warmupEnabled,
        }),
        ...(dto.dailySendLimit !== undefined && {
          dailySendLimit: dto.dailySendLimit,
        }),
        ...(dto.bounceRatePauseThreshold !== undefined && {
          bounceRatePauseThreshold: dto.bounceRatePauseThreshold,
        }),
        ...(dto.complaintRatePauseThreshold !== undefined && {
          complaintRatePauseThreshold: dto.complaintRatePauseThreshold,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'DELIVERY',
      'UPDATE',
      {
        defaultSenderIdentityId: current.defaultSenderIdentityId,
        defaultEmailProviderId: current.defaultEmailProviderId,
        defaultSendingDomain: current.defaultSendingDomain,
      },
      {
        defaultSenderIdentityId: updated.defaultSenderIdentityId,
        defaultEmailProviderId: updated.defaultEmailProviderId,
        defaultSendingDomain: updated.defaultSendingDomain,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Team settings
   */
  async updateTeam(
    accountId: string,
    dto: UpdateTeamSettingsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        ...(dto.defaultDashboardView !== undefined && {
          defaultDashboardView: dto.defaultDashboardView,
        }),
        ...(dto.defaultCampaignView !== undefined && {
          defaultCampaignView: dto.defaultCampaignView,
        }),
        ...(dto.defaultPageSize !== undefined && {
          defaultPageSize: dto.defaultPageSize,
        }),
        ...(dto.allowMemberInvites !== undefined && {
          allowMemberInvites: dto.allowMemberInvites,
        }),
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'TEAM',
      'UPDATE',
      {
        defaultDashboardView: current.defaultDashboardView,
        defaultPageSize: current.defaultPageSize,
      },
      {
        defaultDashboardView: updated.defaultDashboardView,
        defaultPageSize: updated.defaultPageSize,
      },
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Feature Flags
   */
  async updateFeatureFlags(
    accountId: string,
    dto: UpdateFeatureFlagsDto,
    changedBy?: string,
    ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const current = await this.getSettings(accountId);

    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        featureFlags: dto.featureFlags,
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    await this.recordAuditLog(
      accountId,
      'FEATURE_FLAGS',
      'UPDATE',
      current.featureFlags,
      updated.featureFlags,
      changedBy,
      ipAddress,
    );

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * Update Non-business UI preferences
   */
  async updatePreferences(
    accountId: string,
    dto: UpdatePreferencesDto,
    _changedBy?: string,
    _ipAddress?: string,
  ): Promise<AccountSettingsResponse> {
    const updated = await prisma.accountSettings.update({
      where: { accountId },
      data: {
        preferences: dto.preferences,
      },
      include: {
        defaultSenderIdentity: {
          select: { id: true, name: true, email: true, status: true },
        },
        defaultEmailProvider: {
          select: { id: true, name: true, type: true, status: true },
        },
      },
    });

    return updated as unknown as AccountSettingsResponse;
  }

  /**
   * List Settings Audit Logs for the account
   */
  async getAuditLogs(accountId: string, limit = 50) {
    return prisma.settingsAuditLog.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Helper to clear invalid defaults when a provider or sender identity is deleted
   */
  async clearInvalidDefaults(accountId: string) {
    const settings = await prisma.accountSettings.findUnique({
      where: { accountId },
    });

    if (!settings) return;

    const dataToUpdate: any = {};

    if (settings.defaultSenderIdentityId) {
      const sender = await prisma.senderIdentity.findFirst({
        where: {
          id: settings.defaultSenderIdentityId,
          accountId,
          deletedAt: null,
        },
      });
      if (!sender) {
        dataToUpdate.defaultSenderIdentityId = null;
      }
    }

    if (settings.defaultEmailProviderId) {
      const provider = await prisma.emailProvider.findFirst({
        where: {
          id: settings.defaultEmailProviderId,
          accountId,
          deletedAt: null,
        },
      });
      if (!provider) {
        dataToUpdate.defaultEmailProviderId = null;
      }
    }

    if (Object.keys(dataToUpdate).length > 0) {
      await prisma.accountSettings.update({
        where: { accountId },
        data: dataToUpdate,
      });
      this.logger.log(`Cleared invalid defaults for account ${accountId}`);
    }
  }
}
