import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { prisma, DomainStatus, DomainVerificationStatus } from '@repo/database';
import { DomainsService } from './domains.service';
import { DnsResolverService } from './dns-resolver.service';
import { EmailProvidersService } from '../email-providers/email-providers.service';

@Injectable()
export class DnsVerificationService {
  private readonly logger = new Logger(DnsVerificationService.name);

  constructor(
    private readonly domainsService: DomainsService,
    private readonly dnsResolver: DnsResolverService,
    private readonly emailProvidersService: EmailProvidersService,
  ) {}

  async verifyOwnership(accountId: string, domainId: string) {
    // 1. Fetch domain (must be ACTIVE)
    const domain = await this.domainsService.getDomainWithToken(
      accountId,
      domainId,
    );

    if (domain.status !== DomainStatus.ACTIVE) {
      throw new BadRequestException(
        'Cannot verify a suspended or archived domain',
      );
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
        },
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
          failureReason = foundMismatch
            ? 'TXT_VALUE_MISMATCH'
            : 'TXT_NOT_FOUND';
        }
      }
    } catch (error: any) {
      this.logger.error(`DNS resolution failed for ${hostname}`, error);
      isVerified = false;
      failureReason = error.code === 'ETIMEOUT' ? 'DNS_TIMEOUT' : 'DNS_ERROR';
    }

    // 4. Update status
    const finalStatus = isVerified
      ? DomainVerificationStatus.VERIFIED
      : DomainVerificationStatus.FAILED;

    await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        verificationStatus: finalStatus,
        verifiedAt: isVerified ? new Date() : null,
        lastCheckedAt: new Date(),
        failureReason: failureReason,
      },
    });

    if (!isVerified) {
      await this.domainsService.invalidateTrackingConfiguration(
        accountId,
        domainId,
      );
    }

    await prisma.settingsAuditLog.create({
      data: {
        accountId,
        section: 'DOMAIN_VERIFICATION',
        action: isVerified ? 'DOMAIN_VERIFIED' : 'DOMAIN_VERIFICATION_FAILED',
        newValue: { domainId: domain.id, domain: domain.domain },
      },
    });

    return { success: isVerified, status: finalStatus };
  }

  async scanDns(accountId: string, domainId: string) {
    const domain = await this.domainsService.getDomainWithToken(
      accountId,
      domainId,
    );

    // 1. Resolve SPF
    const spf = {
      status: 'NOT_DETECTED',
      records: [] as string[],
    };
    try {
      const txtRecords = await this.dnsResolver.resolveTxt(domain.domain);
      for (const chunks of txtRecords) {
        const value = chunks.join('');
        if (value.startsWith('v=spf1')) {
          spf.status = 'DETECTED';
          spf.records.push(value);
        }
      }
    } catch (err) {
      spf.status = 'ERROR';
    }

    // 2. Resolve DMARC
    const dmarc = {
      status: 'NOT_DETECTED',
      record: null as string | null,
      policy: null as string | null,
    };
    try {
      const dmarcTxtRecords = await this.dnsResolver.resolveTxt(
        `_dmarc.${domain.domain}`,
      );
      for (const chunks of dmarcTxtRecords) {
        const value = chunks.join('');
        if (value.startsWith('v=DMARC1')) {
          dmarc.status = 'DETECTED';
          dmarc.record = value;
          const pMatch = value.match(/p=([^;\s]+)/);
          if (pMatch) {
            dmarc.policy = pMatch[1] || null;
          }
          break;
        }
      }
    } catch (err) {
      dmarc.status = 'ERROR';
    }

    // 3. Obtain provider-specific expected DNS records
    let expectedRecords: any[] = [];
    if (domain.providerId) {
      try {
        const provider = await this.emailProvidersService.getProviderInstance(
          accountId,
          domain.providerId,
        );

        if (
          provider.getCapabilities().supportsDkimGeneration &&
          provider.getExpectedDnsRecords
        ) {
          expectedRecords = await provider.getExpectedDnsRecords(domain.domain);
        }
      } catch (error) {
        this.logger.error(
          `Failed to get provider DNS records for domain ${domain.domain}`,
          error,
        );
      }
    }

    if (domain.purposes.includes('TRACKING')) {
      const trackingCnameTarget = process.env.TRACKING_CNAME_TARGET;
      if (!trackingCnameTarget) {
        expectedRecords.push({
          type: 'CNAME',
          hostname: domain.domain,
          value: 'MISSING_TRACKING_CNAME_TARGET',
          purpose: 'TRACKING',
          _isPlatformError: true,
        });
      } else {
        expectedRecords.push({
          type: 'CNAME',
          hostname: domain.domain,
          value: trackingCnameTarget,
          purpose: 'TRACKING',
          _isPlatformError: false,
        });
      }
    }

    // 4. Verify expected records (live resolution)
    const verifiedExpectedRecords = await Promise.all(
      expectedRecords.map(async (record) => {
        let isMatch = false;
        let isFound = false;
        let isError = false;

        try {
          if (record.type === 'CNAME') {
            const targets = await this.dnsResolver.resolveCname(
              record.hostname,
            );
            if (targets.length > 0) isFound = true;
            isMatch = targets.includes(record.value);
          } else if (record.type === 'TXT') {
            const txts = await this.dnsResolver.resolveTxt(record.hostname);
            if (txts.length > 0) isFound = true;
            for (const chunks of txts) {
              if (chunks.join('') === record.value) {
                isMatch = true;
                break;
              }
            }
          } else if (record.type === 'MX') {
            const mxs = await this.dnsResolver.resolveMx(record.hostname);
            if (mxs.length > 0) isFound = true;
            for (const mx of mxs) {
              if (mx.exchange === record.value) {
                isMatch = true;
                break;
              }
            }
          }
        } catch (e) {
          isError = true;
        }

        let status = 'MISSING';
        if (record._isPlatformError) status = 'ERROR';
        else if (isError) status = 'ERROR';
        else if (isMatch) status = 'VERIFIED';
        else if (isFound) status = 'INVALID';

        return {
          ...record,
          status,
          lastCheckedAt: new Date().toISOString(),
        };
      }),
    );

    // Grouping by purpose to implement PARTIAL
    const recordsByPurpose: Record<string, any[]> = {};
    for (const rec of verifiedExpectedRecords) {
      if (!recordsByPurpose[rec.purpose]) {
        recordsByPurpose[rec.purpose] = [];
      }
      recordsByPurpose[rec.purpose]!.push(rec);
    }

    const aggregateStatusByPurpose: Record<string, string> = {};
    for (const purpose in recordsByPurpose) {
      const records = recordsByPurpose[purpose];
      if (!records || records.length === 0) continue;

      const allVerified = records.every((r) => r.status === 'VERIFIED');
      const hasError = records.some((r) => r.status === 'ERROR');
      const someVerified = records.some((r) => r.status === 'VERIFIED');
      const allMissing = records.every((r) => r.status === 'MISSING');

      if (hasError) aggregateStatusByPurpose[purpose] = 'ERROR';
      else if (allVerified) aggregateStatusByPurpose[purpose] = 'VERIFIED';
      else if (allMissing) aggregateStatusByPurpose[purpose] = 'MISSING';
      else if (someVerified) aggregateStatusByPurpose[purpose] = 'PARTIAL';
      else aggregateStatusByPurpose[purpose] = 'INVALID';
    }

    // 5. Update domain model (do not alter verificationStatus)
    await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        dnsRecords: verifiedExpectedRecords,
        lastCheckedAt: new Date(),
      },
    });

    const trackingRecord = verifiedExpectedRecords.find(
      (r) => r.purpose === 'TRACKING',
    );
    if (
      trackingRecord &&
      trackingRecord.status !== 'VERIFIED' &&
      !trackingRecord._isPlatformError
    ) {
      await this.domainsService.invalidateTrackingConfiguration(
        accountId,
        domainId,
      );
    }

    return {
      success: true,
      spf,
      dmarc,
      dnsRecords: verifiedExpectedRecords,
      aggregateStatusByPurpose,
    };
  }
}
