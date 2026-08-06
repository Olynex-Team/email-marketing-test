import { DynamicModule, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EMAIL_QUEUE_NAME } from './queues/email.queue';
import { CONTACTS_IMPORT_QUEUE_NAME } from './queues/contacts.queue';
import { CONTACTS_EXPORT_QUEUE_NAME } from './queues/contacts-export.queue';
import { CAMPAIGN_QUEUE_NAME } from './queues/campaign.queue';
import { AUTOMATION_QUEUE_NAME } from './queues/automation.queue';
import { WEBHOOK_QUEUE_NAME, WEBHOOK_DLQ_NAME } from './queues/webhook.queue';
import { TRACKING_QUEUE_NAME, TRACKING_DLQ_NAME } from './queues/tracking.queue';
import { SUPPRESSION_IMPORT_QUEUE_NAME, SUPPRESSION_EXPORT_QUEUE_NAME } from './queues/suppression.queue';

@Module({})
export class QueueModule {
  static forRoot(_redisUrl?: string): DynamicModule {
    // If not provided, fallback to standard env vars or localhost
    const host = process.env.REDIS_HOST || 'localhost';
    const port = parseInt(process.env.REDIS_PORT || '6379', 10);
    const password = process.env.REDIS_PASSWORD || undefined;

    return {
      module: QueueModule,
      imports: [
        BullModule.forRoot({
          connection: {
            host,
            port,
            password,
          },
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerEmailQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: EMAIL_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerContactsQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: CONTACTS_IMPORT_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerContactsExportQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: CONTACTS_EXPORT_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerCampaignQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: CAMPAIGN_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerAutomationQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: AUTOMATION_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerWebhookQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: WEBHOOK_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerWebhookDlq(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: WEBHOOK_DLQ_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerTrackingQueue(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: TRACKING_QUEUE_NAME,
        }),
        BullModule.registerQueue({
          name: TRACKING_DLQ_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerSuppressionQueues(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.registerQueue({
          name: SUPPRESSION_IMPORT_QUEUE_NAME,
        }),
        BullModule.registerQueue({
          name: SUPPRESSION_EXPORT_QUEUE_NAME,
        }),
      ],
      exports: [BullModule],
    };
  }
}
