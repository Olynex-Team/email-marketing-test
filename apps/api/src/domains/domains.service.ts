import {
  Injectable,
  NotFoundException,
  ConflictException,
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

  async checkSendingEligibility(
    accountId: string,
    domain: string,
  ): Promise<{
    isEligible: boolean;
    reason?: string;
    hasRecord: boolean;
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

    if (record.status === 'SUSPENDED' || record.status === 'ARCHIVED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: `Domain is ${record.status.toLowerCase()}`,
      };
    }

    if (record.verificationStatus !== 'VERIFIED') {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'Domain ownership has not been verified',
      };
    }

    const purposes = record.purposes as string[];
    if (!purposes.includes('SENDING')) {
      return {
        isEligible: false,
        hasRecord: true,
        reason: 'Domain is not authorized for sending',
      };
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
            };
          }
        }
      } catch (error) {
        return {
          isEligible: false,
          hasRecord: true,
          reason: 'Failed to resolve email provider configuration',
        };
      }
    }

    return { isEligible: true, hasRecord: true };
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
