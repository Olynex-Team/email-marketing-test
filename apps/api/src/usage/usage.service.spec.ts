import { Test, TestingModule } from '@nestjs/testing';
import { UsageService } from './usage.service';
import { prisma } from '@repo/database';

describe('UsageService & Concurrency', () => {
  let service: UsageService;
  const testAccountId = 'test_account_usage_123';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsageService],
    }).compile();

    service = module.get<UsageService>(UsageService);

    // Clean up
    await prisma.transactionalEmailUsage.deleteMany({
      where: { accountId: testAccountId },
    });
  });

  afterAll(async () => {
    await prisma.transactionalEmailUsage.deleteMany({
      where: { accountId: testAccountId },
    });
  });

  it('Requirement: Concurrent Quota Atomic Updates', async () => {
    // 1. Setup a manual record with a limit of 10
    const { periodStart, periodEnd } = service.getCurrentPeriod();
    await prisma.transactionalEmailUsage.create({
      data: {
        accountId: testAccountId,
        periodStart,
        periodEnd,
        emailLimit: 10,
        emailsUsed: 0,
      },
    });

    // 2. Prepare the SQL (this normally upserts, but since it exists, it just returns SQL)
    const quotaSql = await service.prepareQuotaReservation(testAccountId);

    // 3. Fire 20 concurrent queries to consume quota
    const results = await Promise.allSettled(
      Array.from({ length: 20 }).map(async () => {
        const rowsUpdated = await prisma.$executeRaw(quotaSql);
        if (rowsUpdated === 0) {
          throw new Error('quota_exceeded');
        }
        return true;
      }),
    );

    const accepted = results.filter((r) => r.status === 'fulfilled').length;
    const rejected = results.filter((r) => r.status === 'rejected').length;

    // 4. Exactly 10 should be accepted, and 10 rejected due to atomicity
    expect(accepted).toBe(10);
    expect(rejected).toBe(10);

    // 5. Database should read exactly 10 emailsUsed, never 11+
    const finalRecord = await prisma.transactionalEmailUsage.findUnique({
      where: { account_period_unique: { accountId: testAccountId, periodStart } },
    });
    
    expect(finalRecord?.emailsUsed).toBe(10);
    expect(finalRecord?.emailLimit).toBe(10);
  });
});
