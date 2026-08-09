import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { prisma, DomainStatus, DomainVerificationStatus } from '@repo/database';
import type { CreateDomainInput, UpdateDomainInput } from '@repo/validation';
import * as crypto from 'crypto';

@Injectable()
export class DomainsService {
  async createDomain(accountId: string, data: CreateDomainInput) {
    const existing = await prisma.domainVerification.findFirst({
      where: {
        accountId,
        domain: data.domain,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(`Domain ${data.domain} already exists in this account.`);
    }

    if (data.providerId) {
      const provider = await prisma.emailProvider.findFirst({
        where: { id: data.providerId, accountId, deletedAt: null },
      });
      if (!provider) {
        throw new NotFoundException('Selected email provider not found in this account.');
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

    const updated = await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        purposes: data.purposes !== undefined ? data.purposes : undefined,
        providerId: data.providerId !== undefined ? data.providerId : undefined,
      },
    });
    
    const { verificationToken: _, ...safeDomain } = updated;
    return safeDomain;
  }

  async deleteDomain(accountId: string, id: string) {
    const domain = await this.getDomain(accountId, id);

    const deleted = await prisma.domainVerification.update({
      where: { id: domain.id },
      data: { deletedAt: new Date() },
    });
    
    const { verificationToken: _, ...safeDomain } = deleted;
    return safeDomain;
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
      status: domain.verificationStatus
    };
    
    return [platformRecord, ...records];
  }

  async checkSendingEligibility(accountId: string, domain: string): Promise<{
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

    return { isEligible: true, hasRecord: true };
  }
}
