import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { prisma, DomainStatus, DomainVerificationStatus } from '@repo/database';
import type { CreateDomainInput, UpdateDomainInput } from '@repo/validation';

@Injectable()
export class DomainsService {
  async createDomain(accountId: string, data: CreateDomainInput) {
    // Check for duplicate active domain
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

    return prisma.domainVerification.create({
      data: {
        accountId,
        domain: data.domain,
        purposes: data.purposes,
        providerId: data.providerId,
        status: DomainStatus.ACTIVE,
        verificationStatus: DomainVerificationStatus.PENDING,
      },
    });
  }

  async getDomains(accountId: string) {
    return prisma.domainVerification.findMany({
      where: { accountId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDomain(accountId: string, id: string) {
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

    return prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        purposes: data.purposes !== undefined ? data.purposes : undefined,
        providerId: data.providerId !== undefined ? data.providerId : undefined,
      },
    });
  }

  async deleteDomain(accountId: string, id: string) {
    const domain = await this.getDomain(accountId, id);

    return prisma.domainVerification.update({
      where: { id: domain.id },
      data: { deletedAt: new Date() },
    });
  }
}
