import { Injectable, Logger } from '@nestjs/common';
import { prisma } from '@repo/database';
import { Prisma } from '@repo/database';
import { getPlanLimits } from '../billing/billing.config';

@Injectable()
export class CampaignUsageService {
  private readonly logger = new Logger(CampaignUsageService.name);
  
  public getCurrentPeriod() {
    const now = new Date();
    // UTC Calendar Month
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    return { periodStart, periodEnd };
  }

  public async getLimit(accountId: string): Promise<number> {
    const billing = await prisma.workspaceBilling.findUnique({
      where: { accountId },
    });
    
    const plan = billing?.plan || 'FREE';
    const limits = getPlanLimits(plan);
    return limits.campaignEmails;
  }

  /**
   * Initializes the usage record if it doesn't exist yet for the period.
   * Then returns the Prisma.sql template to be executed within the caller's transaction.
   */
  public async prepareQuotaReservation(accountId: string) {
    const { periodStart, periodEnd } = this.getCurrentPeriod();
    const limit = await this.getLimit(accountId);

    await prisma.campaignEmailUsage.upsert({
      where: {
        campaign_account_period_unique: { accountId, periodStart },
      },
      update: {}, 
      create: {
        accountId,
        periodStart,
        periodEnd,
        emailLimit: limit,
      },
    });

    return Prisma.sql`
      UPDATE "CampaignEmailUsage"
      SET "emailsUsed" = "emailsUsed" + 1
      WHERE "accountId" = ${accountId}
        AND "periodStart" = ${periodStart}
        AND "emailsUsed" < "emailLimit"
    `;
  }
}
