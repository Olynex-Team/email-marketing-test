import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import { TrackingEventType, prisma } from '@repo/database';
import { WebhooksService } from './webhooks.service';
import { AwsSesWebhookHandler } from './handlers/aws-ses.handler';
import { PostmarkWebhookHandler } from './handlers/postmark.handler';
import { ResendWebhookHandler } from './handlers/resend.handler';
import { ProviderMessageResolver } from './resolvers/provider-message-resolver.service';
import { WebhookReplayCacheService } from './services/webhook-replay-cache.service';
import { WebhookMetricsService } from './services/webhook-metrics.service';
import { TrackingService } from '../tracking/tracking.service';

jest.mock('@repo/database', () => ({
  prisma: {
    trackingEvent: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    contact: {
      findFirst: jest.fn(),
    },
  },
  TrackingEventType: {
    DELIVERED: 'DELIVERED',
    BOUNCED: 'BOUNCED',
    HARD_BOUNCE: 'HARD_BOUNCE',
    SOFT_BOUNCE: 'SOFT_BOUNCE',
    COMPLAINED: 'COMPLAINED',
    SPAM: 'SPAM',
    UNSUBSCRIBED: 'UNSUBSCRIBED',
    FAILED: 'FAILED',
    DEFERRED: 'DEFERRED',
    DROPPED: 'DROPPED',
    OPENED: 'OPENED',
    CLICKED: 'CLICKED',
    REPLIED: 'REPLIED',
  },
}));

describe('WebhooksModule Unit Tests', () => {
  let service: WebhooksService;
  let awsHandler: AwsSesWebhookHandler;
  let postmarkHandler: PostmarkWebhookHandler;
  let resendHandler: ResendWebhookHandler;
  let replayCache: WebhookReplayCacheService;
  let metrics: WebhookMetricsService;
  let resolver: ProviderMessageResolver;
  let trackingServiceMock: { createEvent: jest.Mock };

  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true });
    trackingServiceMock = {
      createEvent: jest.fn().mockResolvedValue({ id: 'evt-123' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhooksService,
        AwsSesWebhookHandler,
        PostmarkWebhookHandler,
        ResendWebhookHandler,
        ProviderMessageResolver,
        WebhookReplayCacheService,
        WebhookMetricsService,
        {
          provide: TrackingService,
          useValue: trackingServiceMock,
        },
      ],
    }).compile();

    service = module.get<WebhooksService>(WebhooksService);
    awsHandler = module.get<AwsSesWebhookHandler>(AwsSesWebhookHandler);
    postmarkHandler = module.get<PostmarkWebhookHandler>(
      PostmarkWebhookHandler,
    );
    resendHandler = module.get<ResendWebhookHandler>(ResendWebhookHandler);
    resolver = module.get<ProviderMessageResolver>(ProviderMessageResolver);
    replayCache = module.get<WebhookReplayCacheService>(
      WebhookReplayCacheService,
    );
    metrics = module.get<WebhookMetricsService>(WebhookMetricsService);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    replayCache.clear();
    metrics.reset();
    jest.clearAllMocks();
  });

  describe('1. AwsSesWebhookHandler', () => {
    it('handles SubscriptionConfirmation with valid Amazon URL', async () => {
      const result = await awsHandler.verify({
        headers: {},
        body: {
          Type: 'SubscriptionConfirmation',
          SubscribeURL:
            'https://sns.us-east-1.amazonaws.com/?Action=ConfirmSubscription&TopicArn=xyz',
        },
      });

      expect(result.isValid).toBe(true);
      expect(result.isControlMessage).toBe(true);
    });

    it('rejects SubscriptionConfirmation with invalid non-Amazon URL', async () => {
      const result = await awsHandler.verify({
        headers: {},
        body: {
          Type: 'SubscriptionConfirmation',
          SubscribeURL: 'https://attacker.com/confirm',
        },
      });

      expect(result.isValid).toBe(false);
      expect(result.reason).toContain('Invalid SubscribeURL host');
    });

    it('normalizes AWS SES Delivery event', () => {
      const events = awsHandler.normalize({
        headers: {},
        body: {
          Type: 'Notification',
          Message: JSON.stringify({
            eventType: 'Delivery',
            mail: {
              messageId: 'ses-msg-123',
              destination: ['test@example.com'],
            },
            delivery: {
              timestamp: '2026-08-06T10:00:00.000Z',
              smtpResponse: '250 2.0.0 OK',
              processingTimeMillis: 450,
            },
          }),
        },
      });

      expect(events).toHaveLength(1);
      const event = events[0]!;
      expect(event.provider).toBe('AWS_SES');
      expect(event.type).toBe(TrackingEventType.DELIVERED);
      expect(event.providerMessageId).toBe('ses-msg-123');
      expect(event.recipientEmail).toBe('test@example.com');
      expect(event.metadata?.smtpResponse).toBe('250 2.0.0 OK');
    });

    it('normalizes AWS SES Bounce event (Permanent -> HARD_BOUNCE)', () => {
      const events = awsHandler.normalize({
        headers: {},
        body: {
          eventType: 'Bounce',
          mail: { messageId: 'ses-msg-456' },
          bounce: {
            bounceType: 'Permanent',
            bounceSubType: 'General',
            timestamp: '2026-08-06T10:05:00.000Z',
            bouncedRecipients: [
              {
                emailAddress: 'bounced@example.com',
                diagnosticCode: 'smtp; 550 User not found',
                action: 'failed',
                status: '5.1.1',
              },
            ],
          },
        },
      });

      expect(events).toHaveLength(1);
      const event = events[0]!;
      expect(event.type).toBe(TrackingEventType.HARD_BOUNCE);
      expect(event.recipientEmail).toBe('bounced@example.com');
      expect(event.metadata?.diagnosticCode).toBe('smtp; 550 User not found');
    });

    it('normalizes AWS SES Complaint event', () => {
      const events = awsHandler.normalize({
        headers: {},
        body: {
          eventType: 'Complaint',
          mail: { messageId: 'ses-msg-789' },
          complaint: {
            timestamp: '2026-08-06T10:10:00.000Z',
            complainedRecipients: [{ emailAddress: 'complainer@example.com' }],
            complaintFeedbackType: 'abuse',
          },
        },
      });

      expect(events).toHaveLength(1);
      const event = events[0]!;
      expect(event.type).toBe(TrackingEventType.COMPLAINED);
      expect(event.recipientEmail).toBe('complainer@example.com');
      expect(event.metadata?.complaintFeedbackType).toBe('abuse');
    });
  });

  describe('2. PostmarkWebhookHandler', () => {
    it('verifies Postmark secret header correctly', () => {
      process.env.POSTMARK_WEBHOOK_SECRET = 'secret123';

      const valid = postmarkHandler.verify({
        headers: { 'x-postmark-secret': 'secret123' },
        body: {},
      });
      expect(valid.isValid).toBe(true);

      const invalid = postmarkHandler.verify({
        headers: { 'x-postmark-secret': 'wrong-secret' },
        body: {},
      });
      expect(invalid.isValid).toBe(false);

      delete process.env.POSTMARK_WEBHOOK_SECRET;
    });

    it('normalizes Postmark Delivery, HardBounce, and SpamComplaint', () => {
      const delivery = postmarkHandler.normalize({
        headers: {},
        body: {
          RecordType: 'Delivery',
          MessageID: 'pm-msg-001',
          Recipient: 'recipient@domain.com',
          DeliveredAt: '2026-08-06T10:15:00.000Z',
          Tag: 'welcome-campaign',
        },
      });
      expect(delivery[0]!.type).toBe(TrackingEventType.DELIVERED);
      expect(delivery[0]!.providerMessageId).toBe('pm-msg-001');

      const hardBounce = postmarkHandler.normalize({
        headers: {},
        body: {
          RecordType: 'Bounce',
          MessageID: 'pm-msg-002',
          Type: 'HardBounce',
          TypeCode: 1,
          Email: 'bad@domain.com',
          BouncedAt: '2026-08-06T10:16:00.000Z',
          Description: 'The server was not found',
        },
      });
      expect(hardBounce[0]!.type).toBe(TrackingEventType.HARD_BOUNCE);

      const complaint = postmarkHandler.normalize({
        headers: {},
        body: {
          RecordType: 'SpamComplaint',
          MessageID: 'pm-msg-003',
          Email: 'spam@domain.com',
          Details: 'Marked as spam by user',
        },
      });
      expect(complaint[0]!.type).toBe(TrackingEventType.COMPLAINED);
    });
  });

  describe('3. ResendWebhookHandler', () => {
    it('verifies Svix HMAC signature and timestamp freshness', () => {
      process.env.RESEND_WEBHOOK_SECRET =
        'whsec_' +
        Buffer.from('testsecret123456789012345678901234').toString('base64');

      const svixId = 'msg_pld123';
      const svixTimestamp = String(Math.floor(Date.now() / 1000));
      const body = {
        type: 'email.delivered',
        data: { email_id: 're_123', to: ['user@test.com'] },
      };
      const rawBody = JSON.stringify(body);

      const secretBuffer = Buffer.from(
        'testsecret123456789012345678901234',
        'utf8',
      );
      const signature = crypto
        .createHmac('sha256', secretBuffer)
        .update(`${svixId}.${svixTimestamp}.${rawBody}`)
        .digest('base64');

      const valid = resendHandler.verify({
        headers: {
          'svix-id': svixId,
          'svix-timestamp': svixTimestamp,
          'svix-signature': `v1,${signature}`,
        },
        body,
        rawBody,
      });

      expect(valid.isValid).toBe(true);

      // Replay attack with old timestamp (> 300s)
      const oldTimestamp = String(Math.floor(Date.now() / 1000) - 600);
      const expired = resendHandler.verify({
        headers: {
          'svix-id': svixId,
          'svix-timestamp': oldTimestamp,
          'svix-signature': `v1,${signature}`,
        },
        body,
        rawBody,
      });
      expect(expired.isValid).toBe(false);
      expect(expired.reason).toContain('timestamp expired');

      delete process.env.RESEND_WEBHOOK_SECRET;
    });

    it('normalizes Resend events (delivered, bounced, complained, delayed)', () => {
      const delivered = resendHandler.normalize({
        headers: { 'svix-id': 'svix_deliv' },
        body: {
          type: 'email.delivered',
          data: {
            email_id: 'resend_email_1',
            to: ['customer@example.com'],
            subject: 'Your Order Receipt',
          },
        },
      });
      expect(delivered[0]!.type).toBe(TrackingEventType.DELIVERED);
      expect(delivered[0]!.providerMessageId).toBe('resend_email_1');

      const bounced = resendHandler.normalize({
        headers: { 'svix-id': 'svix_bounce' },
        body: {
          type: 'email.bounced',
          data: {
            email_id: 'resend_email_2',
            to: ['bad@example.com'],
            bounce_type: 'permanent',
            reason: 'Mailbox full',
          },
        },
      });
      expect(bounced[0]!.type).toBe(TrackingEventType.HARD_BOUNCE);
      expect(bounced[0]!.metadata?.reason).toBe('Mailbox full');

      const delayed = resendHandler.normalize({
        headers: { 'svix-id': 'svix_delayed' },
        body: {
          type: 'email.delivery_delayed',
          data: {
            email_id: 'resend_email_3',
            to: ['delayed@example.com'],
            reason: 'Greylisted',
          },
        },
      });
      expect(delayed[0]!.type).toBe(TrackingEventType.DEFERRED);
    });
  });

  describe('4. WebhookReplayCacheService & WebhookMetricsService', () => {
    it('detects duplicate events within TTL window', async () => {
      const isReplay1 = await replayCache.isReplay('AWS_SES', 'evt_unique_1');
      expect(isReplay1).toBe(false);

      const isReplay2 = await replayCache.isReplay('AWS_SES', 'evt_unique_1');
      expect(isReplay2).toBe(true);

      const isReplayOther = await replayCache.isReplay(
        'AWS_SES',
        'evt_unique_2',
      );
      expect(isReplayOther).toBe(false);
    });

    it('tracks metrics accurately across providers', () => {
      metrics.recordReceived('AWS_SES', 2);
      metrics.recordVerified('AWS_SES', 2);
      metrics.recordProcessed('AWS_SES', 2);

      metrics.recordReceived('POSTMARK', 1);
      metrics.recordRejected('POSTMARK', 'Invalid secret');

      const summary = metrics.getMetrics();
      expect(summary.totals.received).toBe(3);
      expect(summary.totals.verified).toBe(2);
      expect(summary.totals.processed).toBe(2);
      expect(summary.totals.rejected).toBe(1);
      expect(summary.providers['AWS_SES']!.processed).toBe(2);
      expect(summary.providers['POSTMARK']!.rejected).toBe(1);
    });
  });

  describe('5. WebhooksService Ingestion Pipeline', () => {
    it('throws NotFoundException for unsupported provider', async () => {
      await expect(
        service.handleIncomingWebhook('UNKNOWN_PROVIDER', {
          headers: {},
          body: {},
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws UnauthorizedException on verification failure', async () => {
      process.env.POSTMARK_WEBHOOK_SECRET = 'correct';
      await expect(
        service.handleIncomingWebhook('POSTMARK', {
          headers: { 'x-postmark-secret': 'wrong' },
          body: {},
        }),
      ).rejects.toThrow(UnauthorizedException);
      delete process.env.POSTMARK_WEBHOOK_SECRET;
    });

    it('returns healthy status and diagnostics in getHealth()', () => {
      const health = service.getHealth();
      expect(health.status).toBe('healthy');
      expect(health.module).toBe('webhooks');
      expect(health.supportedProviders).toContain('AWS_SES');
      expect(health.supportedProviders).toContain('POSTMARK');
      expect(health.supportedProviders).toContain('RESEND');
    });

    it('processes inbound webhook payload, resolves entities, and creates TrackingEvent', async () => {
      // Mock prior event lookup
      (prisma.trackingEvent.findFirst as jest.Mock)
        .mockResolvedValueOnce({
          accountId: 'acc_123',
          campaignId: 'cmp_123',
          campaignRecipientId: 'rec_123',
          contactId: 'cnt_123',
          senderIdentityId: 'snd_123',
          providerId: 'prv_123',
        }) // 1st call for lookup
        .mockResolvedValueOnce(null); // 2nd call for duplicate check (no duplicate)

      const result = await service.handleIncomingWebhook('AWS_SES', {
        headers: {},
        body: {
          eventType: 'Delivery',
          mail: {
            messageId: 'msg-success-123',
            destination: ['user@test.com'],
          },
          delivery: {
            timestamp: new Date().toISOString(),
            smtpResponse: '250 OK',
          },
        },
      });

      expect(result.success).toBe(true);
      expect(result.processedCount).toBe(1);
      expect(trackingServiceMock.createEvent).toHaveBeenCalledWith(
        'acc_123',
        expect.objectContaining({
          campaignId: 'cmp_123',
          campaignRecipientId: 'rec_123',
          contactId: 'cnt_123',
          type: TrackingEventType.DELIVERED,
          source: 'WEBHOOK',
        }),
      );
    });

    it('falls back to Contact lookup when providerMessageId is not found', async () => {
      (prisma.trackingEvent.findFirst as jest.Mock)
        .mockResolvedValueOnce(null) // Not found by messageId
        .mockResolvedValueOnce(null); // Not duplicate

      (prisma.contact.findFirst as jest.Mock).mockResolvedValueOnce({
        id: 'contact_abc',
        accountId: 'acc_xyz',
      });

      const result = await service.handleIncomingWebhook('POSTMARK', {
        headers: {},
        body: {
          RecordType: 'Delivery',
          MessageID: 'pm-msg-unknown',
          Recipient: 'fallback@domain.com',
          DeliveredAt: new Date().toISOString(),
        },
      });

      expect(result.success).toBe(true);
      expect(trackingServiceMock.createEvent).toHaveBeenCalledWith(
        'acc_xyz',
        expect.objectContaining({
          contactId: 'contact_abc',
          type: TrackingEventType.DELIVERED,
          source: 'WEBHOOK',
        }),
      );
    });
  });
});
