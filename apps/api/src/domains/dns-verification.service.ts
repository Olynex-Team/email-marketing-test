import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { prisma, DomainStatus, DomainVerificationStatus } from '@repo/database';
import { DomainsService } from './domains.service';
import { DnsResolverService } from './dns-resolver.service';

@Injectable()
export class DnsVerificationService {
  private readonly logger = new Logger(DnsVerificationService.name);

  constructor(
    private readonly domainsService: DomainsService,
    private readonly dnsResolver: DnsResolverService,
  ) {}

  async verifyOwnership(accountId: string, domainId: string) {
    // 1. Fetch domain (must be ACTIVE)
    const domain = await this.domainsService.getDomainWithToken(accountId, domainId);

    if (domain.status !== DomainStatus.ACTIVE) {
      throw new BadRequestException('Cannot verify a suspended or archived domain');
    }

    if (domain.verificationStatus === DomainVerificationStatus.VERIFIED) {
      return { success: true, status: DomainVerificationStatus.VERIFIED };
    }

    // 2. Set to VERIFYING
    if (
      domain.verificationStatus === DomainVerificationStatus.PENDING ||
      domain.verificationStatus === DomainVerificationStatus.FAILED
    ) {
      await prisma.domainVerification.update({
        where: { id: domain.id },
        data: { 
          verificationStatus: DomainVerificationStatus.VERIFYING,
          lastCheckedAt: new Date(),
        },
      });
      
      await prisma.settingsAuditLog.create({
        data: {
          accountId,
          section: 'DOMAIN_VERIFICATION',
          action: 'DOMAIN_VERIFICATION_STARTED',
          newValue: { domainId: domain.id, domain: domain.domain },
        }
      });
    }

    // 3. Resolve TXT
    const hostname = `_platform-verify.${domain.domain}`;
    const expectedValue = `v=platform-verify token=${domain.verificationToken}`;
    
    let isVerified = false;
    let failureReason: string | null = null;
    
    try {
      const txtRecords = await this.dnsResolver.resolveTxt(hostname);
      
      if (txtRecords.length === 0) {
        failureReason = 'TXT_NOT_FOUND';
      } else {
        // Node's resolveTxt returns an array of string arrays (one array per record, split by chunks)
        let foundMismatch = false;
        for (const recordChunks of txtRecords) {
          const recordValue = recordChunks.join('');
          if (recordValue === expectedValue) {
            isVerified = true;
            failureReason = null;
            break;
          } else if (recordValue.startsWith('v=platform-verify')) {
            foundMismatch = true;
          }
        }
        
        if (!isVerified) {
          failureReason = foundMismatch ? 'TXT_VALUE_MISMATCH' : 'TXT_NOT_FOUND';
        }
      }
    } catch (error: any) {
      this.logger.error(`DNS resolution failed for ${hostname}`, error);
      isVerified = false;
      failureReason = error.code === 'ETIMEOUT' ? 'DNS_TIMEOUT' : 'DNS_ERROR';
    }

    // 4. Update status
    const finalStatus = isVerified ? DomainVerificationStatus.VERIFIED : DomainVerificationStatus.FAILED;

    await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        verificationStatus: finalStatus,
        verifiedAt: isVerified ? new Date() : null,
        lastCheckedAt: new Date(),
        failureReason: failureReason,
      },
    });

    await prisma.settingsAuditLog.create({
      data: {
        accountId,
        section: 'DOMAIN_VERIFICATION',
        action: isVerified ? 'DOMAIN_VERIFIED' : 'DOMAIN_VERIFICATION_FAILED',
        newValue: { domainId: domain.id, domain: domain.domain },
      }
    });

    return { success: isVerified, status: finalStatus };
  }
}
