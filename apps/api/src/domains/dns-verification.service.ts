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

    // 2. Resolve DMARC (with parent organizational domain fallback per RFC 7489)
    const dmarc = {
      status: 'NOT_DETECTED',
      record: null as string | null,
      policy: null as string | null,
    };
    try {
      const labels = domain.domain.split('.').filter(Boolean);
      const dmarcCandidates: string[] = [];
      for (let i = 0; i <= Math.max(0, labels.length - 2); i++) {
        dmarcCandidates.push(`_dmarc.${labels.slice(i).join('.')}`);
      }

      for (const dmarcHost of dmarcCandidates) {
        const dmarcTxtRecords = await this.dnsResolver.resolveTxt(dmarcHost);
        for (const chunks of dmarcTxtRecords) {
          const value = this.normalizeTxtValue(chunks.join(''));
          if (value.startsWith('v=DMARC1')) {
            dmarc.status = 'DETECTED';
            dmarc.record = value;
            const pMatch = value.match(/p=([^;\s]+)/i);
            if (pMatch) {
              dmarc.policy = pMatch[1] || null;
            }
            break;
          }
        }
        if (dmarc.status === 'DETECTED') break;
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
          const suffix = `.${domain.domain.toLowerCase()}`;
          const configuredMailFrom = domain.mailFromDomain?.toLowerCase();
          const mailFromSubdomain =
            configuredMailFrom && configuredMailFrom.endsWith(suffix)
              ? configuredMailFrom.slice(0, -suffix.length)
              : undefined;
          expectedRecords = mailFromSubdomain
            ? await provider.getExpectedDnsRecords(
                domain.domain,
                mailFromSubdomain,
              )
            : await provider.getExpectedDnsRecords(domain.domain);
        }
      } catch (error) {
        this.logger.error(
          `Failed to get provider DNS records for domain ${domain.domain}`,
          error,
        );
      }
    }

    if (domain.purposes.includes('TRACKING')) {
      const trackingCnameTarget = this.resolveTrackingCnameTarget();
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
        if (record._isPlatformError) {
          return {
            ...record,
            status: 'ERROR',
            lastCheckedAt: new Date().toISOString(),
          };
        }

        let isMatch = false;
        let isFound = false;
        let isError = false;

        try {
          if (record.type === 'CNAME') {
            const targets = await this.dnsResolver.resolveCname(
              record.hostname,
            );
            if (targets.length > 0) isFound = true;
            const expectedTarget = this.normalizeDnsHost(
              String(record.value || ''),
            );
            isMatch = targets.some(
              (target) => this.normalizeDnsHost(target) === expectedTarget,
            );
          } else if (record.type === 'TXT') {
            const txts = await this.dnsResolver.resolveTxt(record.hostname);
            if (txts.length > 0) isFound = true;
            const expectedTxt = this.normalizeTxtValue(
              String(record.value || ''),
            );
            for (const chunks of txts) {
              if (this.normalizeTxtValue(chunks.join('')) === expectedTxt) {
                isMatch = true;
                break;
              }
            }
          } else if (record.type === 'MX') {
            const mxs = await this.dnsResolver.resolveMx(record.hostname);
            if (mxs.length > 0) isFound = true;
            const expectedMx = this.parseExpectedMx(String(record.value || ''));
            for (const mx of mxs) {
              if (
                this.normalizeDnsHost(mx.exchange) === expectedMx.exchange &&
                (expectedMx.priority === null ||
                  mx.priority === expectedMx.priority)
              ) {
                isMatch = true;
                break;
              }
            }
          }
        } catch (e) {
          isError = true;
        }

        let status = 'MISSING';
        if (isError) status = 'ERROR';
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

    // 5. Update domain model including persisted SPF/DMARC/MAIL_FROM statuses
    const mailFromRecord = verifiedExpectedRecords.find(
      (r) => r.purpose === 'MAIL_FROM',
    );
    const mailFromStatus = aggregateStatusByPurpose['MAIL_FROM'] || null;

    await prisma.domainVerification.update({
      where: { id: domain.id },
      data: {
        dnsRecords: verifiedExpectedRecords,
        spfStatus: spf.status,
        dmarcStatus: dmarc.status,
        ...(mailFromRecord?.hostname
          ? { mailFromDomain: mailFromRecord.hostname }
          : {}),
        ...(mailFromStatus ? { mailFromStatus } : {}),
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

  /**
   * Resolve the CNAME target for click/open tracking domains from TRACKING_CNAME_TARGET,
   * falling back to a public non-localhost API_URL hostname when available.
   */
  private resolveTrackingCnameTarget(): string | null {
    const explicit = process.env.TRACKING_CNAME_TARGET?.trim();
    if (explicit) {
      return this.normalizeDnsHost(explicit);
    }

    const apiUrl = process.env.API_URL?.trim();
    if (!apiUrl) return null;

    try {
      const host = new URL(apiUrl).hostname.toLowerCase();
      const isLocalOrIp =
        !host.includes('.') ||
        host === 'localhost' ||
        host === '0.0.0.0' ||
        host.endsWith('.local') ||
        /^\d+\.\d+\.\d+\.\d+$/.test(host);
      return isLocalOrIp ? null : host;
    } catch {
      return null;
    }
  }

  private normalizeDnsHost(value: string): string {
    return value.trim().toLowerCase().replace(/\.$/, '');
  }

  private normalizeTxtValue(value: string): string {
    return value.trim().replace(/^"+|"+$/g, '').trim();
  }

  private parseExpectedMx(value: string): {
    priority: number | null;
    exchange: string;
  } {
    const match = value.trim().match(/^(\d+)\s+(.+)$/);
    if (match && match[1] && match[2]) {
      return {
        priority: Number(match[1]),
        exchange: this.normalizeDnsHost(match[2]),
      };
    }
    return {
      priority: null,
      exchange: this.normalizeDnsHost(value),
    };
  }
}
