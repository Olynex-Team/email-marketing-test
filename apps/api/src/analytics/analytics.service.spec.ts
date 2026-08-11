import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { prisma } from '@repo/database';

describe('AnalyticsService & Deduplication', () => {
  let service: AnalyticsService;
  const testAccountId = 'test_analytics_account_123';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AnalyticsService],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);

    // Clean up
    await prisma.trackingEvent.deleteMany({ where: { accountId: testAccountId } });
    await prisma.transactionalEmail.deleteMany({ where: { accountId: testAccountId } });
  });

  afterAll(async () => {
    await prisma.trackingEvent.deleteMany({ where: { accountId: testAccountId } });
    await prisma.transactionalEmail.deleteMany({ where: { accountId: testAccountId } });
  });

  it('Requirement: Correct Deduplication of Inbound Events', async () => {
    // 1. Setup 1 Sent Email
    await prisma.transactionalEmail.create({
      data: {
        id: 'tx_email_1',
        messageId: 'msg_test_1',
        accountId: testAccountId,
        senderIdentityId: 'test_sender_id',
        providerId: 'test_provider_id',
        from: 'test@test.com',
        to: 'user@user.com',
        subject: 'Test',
        status: 'SENT',
      },
    });

    // 2. Setup 3 DELIVERED events for the SAME providerMessageId (Duplicates)
    // This happens if SES sends the webhook 3 times.
    const createEvent = (type: any, providerMessageId: string) =>
      prisma.trackingEvent.create({
        data: {
          accountId: testAccountId,
          type,
          providerMessageId,
        },
      });

    await createEvent('DELIVERED', 'provider_msg_1');
    await createEvent('DELIVERED', 'provider_msg_1');
    await createEvent('DELIVERED', 'provider_msg_1');

    // 3. Setup 1 OPENED event for that message
    await createEvent('OPENED', 'provider_msg_1');

    // 4. Query Analytics
    const now = new Date();
    const startDate = new Date(now.getTime() - 100000);
    const endDate = new Date(now.getTime() + 100000);

    const metrics = await service.getTransactionalMetrics(testAccountId, startDate, endDate);

    // 5. Assertions
    expect(metrics.sent).toBe(1);
    expect(metrics.delivered).toBe(1); // Not 3!
    expect(metrics.opened).toBe(1);
    expect(metrics.deliveryRate).toBe(100);
    expect(metrics.openRate).toBe(100);
  });
});
