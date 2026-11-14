import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, DomainStatus, DomainVerificationStatus } from '@repo/database';
import type { CreateDomainInput, UpdateDomainInput } from '@repo/validation';
import * as crypto from 'crypto';
import { EmailProvidersService } from '../email-providers/email-providers.service';

@Injectable()
export class DomainsService {
  constructor(private readonly emailProvidersService: EmailProvidersService) {}
  async createDomain(accountId: string, data: CreateDomainInput) {
    const existing = await prisma.domainVerification.findFirst({
      where: {
        accountId,
        domain: data.domain,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Domain ${data.domain} already exists in this account.`,
      );
    }

    if (data.providerId) {
      const provider = await prisma.emailProvider.findFirst({
        where: { id: data.providerId, accountId, deletedAt: null },
      });
      if (!provider) {
        throw new NotFoundException(
          'Selected email provider not found in this account.',
        );
      }
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');

    const domain = await prisma.domainVerification.create({
      data: {
        accountId,
        domain: data.domain,
        purposes: data.purposes,
        providerId: data.providerId,
        status: DomainStatus.ACTIVE,
        verificationStatus: DomainVerificationStatus.PENDING,
        verificationToken,
      },
    });

    const { verificationToken: _token, ...safeDomain } = domain;
    return safeDomain;
  }

  async getDomains(accountId: string) {
    const domains = await prisma.domainVerification.findMany({
      where: { accountId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    return domains.map(({ verificationToken: _, ...d }) => d);
  }

  async getDomain(accountId: string, id: string) {
    const domain = await prisma.domainVerification.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!domain) {
      throw new NotFoundException('Domain not found');
    }

    const { verificationToken: _, ...safeDomain } = domain;
    return safeDomain;
  }

  async getDomainWithToken(accountId: string, id: string) {
    const domain = await prisma.domainVerification.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!domain) {
      throw new NotFoundException('Domain not found');
    }

    return domain;
  }

  async updateDomain(accountId: string, id: string, data: UpdateDomainInput) {
    const domain = await this.getDomain(accountId, id);

    let dnsRecordsToUpdate = undefined;
    if (
      data.providerId !== undefined &&
      data.providerId !== domain.providerId
    ) {
      const currentRecords = Array.isArray(domain.dnsRecords)
        ? domain.dnsRecords
        : [];
      dnsRecordsToUpdate = currentRecords.filter(
        (r: any) => r.purpose === 'TRACKING',
      );
    }

    const updated = await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        purposes: data.purposes !== undefined ? data.purposes : undefined,
        providerId: data.providerId !== undefined ? data.providerId : undefined,
        dnsRecords:
          dnsRecordsToUpdate !== undefined ? dnsRecordsToUpdate : undefined,
      },
    });

    if (data.purposes && !data.purposes.includes('TRACKING')) {
      await this.invalidateTrackingConfiguration(accountId, id);
    }

    const { verificationToken: _, ...safeDomain } = updated;
    return safeDomain;
  }

  async deleteDomain(accountId: string, id: string) {
    const domain = await this.getDomain(accountId, id);

    const deleted = await prisma.domainVerification.update({
      where: { id: domain.id },
      data: { deletedAt: new Date() },
    });

    await this.invalidateTrackingConfiguration(accountId, id);

    const { verificationToken: _, ...safeDomain } = deleted;
    return safeDomain;
  }

  async invalidateTrackingConfiguration(accountId: string, domainId: string) {
    await prisma.accountSettings.updateMany({
      where: { accountId, trackingDomainId: domainId },
      data: { trackingDomainId: null, customTrackingDomain: null },
    });
  }

  async getDnsRecords(accountId: string, id: string) {
    const domain = await this.getDomainWithToken(accountId, id);

    const records = Array.isArray(domain.dnsRecords) ? domain.dnsRecords : [];

    // Always append the platform ownership verification TXT record to the required list.
    const platformRecord = {
      type: 'TXT',
      hostname: `_platform-verify.${domain.domain}`,
      value: `v=platform-verify token=${domain.verificationToken}`,
      purpose: 'PLATFORM_OWNERSHIP',
      status: domain.verificationStatus,
    };

    return [platformRecord, ...records];
  }

  /**
   * Configure a Custom MAIL FROM subdomain (defaults to "bounce") on the domain's
   * linked sending provider and merge its MAIL_FROM DNS records into the domain record list.
   */
  async configureMailFrom(
    accountId: string,
    id: string,
    subdomain?: string,
  ) {
    const domain = await this.getDomainWithToken(accountId, id);

    if (!domain.providerId) {
      throw new BadRequestException(
        'Link a sending email provider (such as AWS SES) before configuring a custom MAIL FROM domain.',
      );
    }

    const rawInput = (subdomain || 'bounce').trim().toLowerCase();
    const suffix = `.${domain.domain.toLowerCase()}`;
    const labelPart = rawInput.endsWith(suffix)
      ? rawInput.slice(0, -suffix.length)
      : rawInput;
    const cleanLabel = labelPart
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '');

    if (!cleanLabel) {
      throw new BadRequestException(
        'Invalid MAIL FROM subdomain. Provide a DNS label like "bounce" or "mail".',
      );
    }

    const fallbackMailFromDomain = `${cleanLabel}.${domain.domain.toLowerCase()}`;
    const provider = await this.emailProvidersService.getProviderInstance(
      accountId,
      domain.providerId,
    );

    if (typeof provider.configureMailFrom !== 'function') {
      throw new BadRequestException(
        'Connected email provider does not support automated custom MAIL FROM configuration.',
      );
    }

    const providerResult = await provider.configureMailFrom(
      domain.domain,
      cleanLabel,
    );

    if (
      providerResult &&
      !Array.isArray(providerResult) &&
      providerResult.success === false
    ) {
      throw new BadRequestException(
        providerResult.error ||
          'Failed to configure Custom MAIL FROM domain with email provider.',
      );
    }

    const generatedRecords = Array.isArray(providerResult)
      ? providerResult
      : Array.isArray(providerResult?.records)
        ? providerResult.records
        : [];
    const effectiveMailFromDomain =
      (!Array.isArray(providerResult) && providerResult?.mailFromDomain) ||
      fallbackMailFromDomain;

    const existingRecords = Array.isArray(domain.dnsRecords)
      ? (domain.dnsRecords as any[]).filter(
          (r: any) => r?.purpose !== 'MAIL_FROM',
        )
      : [];

    const mergedRecords = [...existingRecords, ...generatedRecords];

    const updated = await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        mailFromDomain: effectiveMailFromDomain,
        mailFromStatus: 'PENDING',
        dnsRecords: mergedRecords as any,
      },
    });

    const { verificationToken: _, ...safeDomain } = updated;
    return {
      ...safeDomain,
      mailFromRecords: generatedRecords,
    };
  }

  async checkSendingEligibility(
    accountId: string,
    domain: string,
    options?: { requireScannedSpfDmarc?: boolean },
  ): Promise<{
    isEligible: boolean;
    reason?: string;
    hasRecord: boolean;
    authDetails?: {
      spfStatus: string;
      dmarcStatus: string;
      mailFromDomain: string | null;
      mailFromStatus: string | null;
    };
  }> {
    const record = await prisma.domainVerification.findFirst({
      where: {
        accountId,
        domain: domain.toLowerCase(),
        deletedAt: null,
      },
    });

    if (!record) {
      return { isEligible: false, hasRecord: false };
    }

    const authDetails = {
      spfStatus: (record as any).spfStatus || 'UNKNOWN',
      dmarcStatus: (record as any).dmarcStatus || 'UNKNOWN',
      mailFromDomain: (record as any).mailFromDomain || null,
      mailFromStatus: (record as any).mailFromStatus || null,
    };

    if (record.status === 'SUSPENDED' || record.status === 'ARCHIVED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: `Domain is ${record.status.toLowerCase()}`,
        authDetails,
      };
    }

    if (record.verificationStatus !== 'VERIFIED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'Domain ownership has not been verified',
        authDetails,
      };
    }

    const purposes = record.purposes as string[];
    if (!purposes.includes('SENDING')) {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'Domain is not authorized for sending',
        authDetails,
      };
    }

    if (authDetails.spfStatus === 'NOT_DETECTED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'SPF record was not detected in DNS scan',
        authDetails,
      };
    }

    if (authDetails.dmarcStatus === 'NOT_DETECTED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'DMARC record was not detected in DNS scan',
        authDetails,
      };
    }

    if (options?.requireScannedSpfDmarc) {
      if (authDetails.spfStatus !== 'DETECTED') {
        return {
          isEligible: false,
          hasRecord: true,
          reason: 'SPF DNS check has not passed yet. Run Verify DNS on your domain.',
          authDetails,
        };
      }
      if (authDetails.dmarcStatus !== 'DETECTED') {
        return {
          isEligible: false,
          hasRecord: true,
          reason: 'DMARC DNS check has not passed yet. Add a DMARC TXT record and run Verify DNS.',
          authDetails,
        };
      }
    }

    if (record.providerId) {
      try {
        const provider = await this.emailProvidersService.getProviderInstance(
          accountId,
          record.providerId,
        );
        const capabilities = provider.getCapabilities();
        const dnsRecords = Array.isArray(record.dnsRecords)
          ? record.dnsRecords
          : [];

        const hasMissingRequired = dnsRecords.some(
          (r: any) => r.required === true && r.status !== 'VERIFIED',
        );
        if (hasMissingRequired) {
          return {
            isEligible: false,
            hasRecord: true,
            reason: 'Required provider DNS records have not been verified',
            authDetails,
          };
        }

        if (capabilities.supportsDkimGeneration === true) {
          const dkimRecords = dnsRecords.filter(
            (r: any) => r.purpose === 'DKIM',
          );
          if (dkimRecords.length === 0) {
            return {
              isEligible: false,
              hasRecord: true,
              reason: 'DKIM verification is incomplete',
              authDetails,
            };
          }
          const hasUnverifiedDkim = dkimRecords.some(
            (r: any) => r.status !== 'VERIFIED',
          );
          if (hasUnverifiedDkim) {
            return {
              isEligible: false,
              hasRecord: true,
              reason: 'DKIM verification is incomplete',
              authDetails,
            };
          }
        }
      } catch (error) {
        return {
          isEligible: false,
          hasRecord: true,
          reason: 'Failed to resolve email provider configuration',
          authDetails,
        };
      }
    }

    return { isEligible: true, hasRecord: true, authDetails };
  }

  async checkTrackingEligibility(
    accountId: string,
    domainId: string,
  ): Promise<{
    isEligible: boolean;
    reason?: string;
  }> {
    const record = await prisma.domainVerification.findFirst({
      where: {
        id: domainId,
        accountId,
        deletedAt: null,
      },
    });

    if (!record) {
      return { isEligible: false, reason: 'Domain not found' };
    }

    if (record.status !== 'ACTIVE') {
      return {
        isEligible: false,
        reason: `Domain is ${record.status.toLowerCase()}`,
      };
    }

    if (record.verificationStatus !== 'VERIFIED') {
      return {
        isEligible: false,
        reason: 'Domain ownership has not been verified',
      };
    }

    const purposes = record.purposes as string[];
    if (!purposes.includes('TRACKING')) {
      return {
        isEligible: false,
        reason: 'Domain is not authorized for tracking',
      };
    }

    const dnsRecords = Array.isArray(record.dnsRecords)
      ? record.dnsRecords
      : [];
    const trackingCname = dnsRecords.find(
      (r: any) =>
        r.type === 'CNAME' &&
        r.purpose === 'TRACKING' &&
        r.status === 'VERIFIED',
    );

    if (!trackingCname) {
      return {
        isEligible: false,
        reason: 'Tracking CNAME record is not verified',
      };
    }

    return { isEligible: true };
  }
}
