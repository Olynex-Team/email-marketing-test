import { Injectable, Logger } from '@nestjs/common';
import { prisma } from '@repo/database';
import { Prisma } from '@repo/database';

@Injectable()
export class UsageService {
  private readonly logger = new Logger(UsageService.name);
  
  public getCurrentPeriod() {
    const now = new Date();
    // UTC Calendar Month
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    return { periodStart, periodEnd };
  }

  public getDefaultQuota(): number {
    return parseInt(process.env.DEFAULT_TRANSACTIONAL_EMAIL_QUOTA || '10000', 10);
  }

  /**
   * Initializes the usage record if it doesn't exist yet for the period.
   * Then returns the Prisma.sql template to be executed within the caller's transaction.
   */
  public async prepareQuotaReservation(accountId: string) {
    const { periodStart, periodEnd } = this.getCurrentPeriod();
    const defaultLimit = this.getDefaultQuota();

    // 1. Ensure the monthly record exists BEFORE running the reservation SQL inside the transaction
    await prisma.transactionalEmailUsage.upsert({
      where: {
        account_period_unique: { accountId, periodStart },
      },
      update: {}, // do nothing if it exists
      create: {
        accountId,
        periodStart,
        periodEnd,
        emailLimit: defaultLimit,
      },
    });

    // 2. Return parameterized Raw SQL to prevent SQL injection and allow transaction execution
    return Prisma.sql`
      UPDATE "TransactionalEmailUsage"
      SET "emailsUsed" = "emailsUsed" + 1
      WHERE "accountId" = ${accountId}
        AND "periodStart" = ${periodStart}
        AND "emailsUsed" < "emailLimit"
    `;
  }
}
