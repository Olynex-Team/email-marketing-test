import { DynamicModule, Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { EMAIL_QUEUE_NAME, CAMPAIGN_EMAIL_QUEUE_NAME } from "./queues/email.queue";
import { CONTACTS_IMPORT_QUEUE_NAME } from "./queues/contacts.queue";
import { CONTACTS_EXPORT_QUEUE_NAME } from "./queues/contacts-export.queue";
import { CAMPAIGN_QUEUE_NAME } from "./queues/campaign.queue";
import { AUTOMATION_QUEUE_NAME } from "./queues/automation.queue";
import { WEBHOOK_QUEUE_NAME, WEBHOOK_DLQ_NAME } from "./queues/webhook.queue";
import {
  TRACKING_QUEUE_NAME,
  TRACKING_DLQ_NAME,
} from "./queues/tracking.queue";
import {
  SUPPRESSION_IMPORT_QUEUE_NAME,
  SUPPRESSION_EXPORT_QUEUE_NAME,
} from "./queues/suppression.queue";
import {
  OUTBOUND_WEBHOOK_QUEUE_NAME,
  OUTBOUND_WEBHOOK_DLQ_NAME,
} from "./queues/outbound-webhook.queue";
@Module({})
export class QueueModule {
  static forRoot(customRedisUrl?: string): DynamicModule {
    const redisUrl = customRedisUrl || process.env.REDIS_URL;
    let connectionConfig: any;

    if (redisUrl) {
      try {
        const parsed = new URL(redisUrl);
        connectionConfig = {
          host: parsed.hostname,
          port: parseInt(parsed.port || "6379", 10),
          username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
          password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
          ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
        };
      } catch {
        connectionConfig = {
          host: process.env.REDIS_HOST || "localhost",
          port: parseInt(process.env.REDIS_PORT || "6379", 10),
          password: process.env.REDIS_PASSWORD || undefined,
        };
      }
    } else {
      connectionConfig = {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379", 10),
        password: process.env.REDIS_PASSWORD || undefined,
      };
    }

    return {
      module: QueueModule,
      imports: [
        BullModule.forRoot({
          connection: connectionConfig,
        }),
      ],
      exports: [BullModule],
    };
  }

  static registerEmailQueue(): DynamicModule {
    const q = BullModule.registerQueue({
      name: EMAIL_QUEUE_NAME,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: true, // Immediately free memory and lock, deduplication is handled by DB state (SENT)
        removeOnFail: {
          age: 24 * 3600, // Retain failed jobs for 24 hours for operational debugging and temporary deduplication
          count: 10000,
        },
      },
    });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerCampaignEmailQueue(): DynamicModule {
    const q = BullModule.registerQueue({
      name: CAMPAIGN_EMAIL_QUEUE_NAME,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: {
          age: 24 * 3600,
          count: 10000,
        },
      },
    });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerContactsQueue(): DynamicModule {
    const q = BullModule.registerQueue({ name: CONTACTS_IMPORT_QUEUE_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerContactsExportQueue(): DynamicModule {
    const q = BullModule.registerQueue({ name: CONTACTS_EXPORT_QUEUE_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerCampaignQueue(): DynamicModule {
    const q = BullModule.registerQueue({ name: CAMPAIGN_QUEUE_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerAutomationQueue(): DynamicModule {
    const q = BullModule.registerQueue({ name: AUTOMATION_QUEUE_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerWebhookQueue(): DynamicModule {
    const q = BullModule.registerQueue({ name: WEBHOOK_QUEUE_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerWebhookDlq(): DynamicModule {
    const q = BullModule.registerQueue({ name: WEBHOOK_DLQ_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerTrackingQueue(): DynamicModule {
    const q1 = BullModule.registerQueue({ name: TRACKING_QUEUE_NAME });
    const q2 = BullModule.registerQueue({ name: TRACKING_DLQ_NAME });
    return {
      module: QueueModule,
      imports: [q1, q2],
      exports: [q1, q2],
    };
  }

  static registerSuppressionQueues(): DynamicModule {
    const q1 = BullModule.registerQueue({
      name: SUPPRESSION_IMPORT_QUEUE_NAME,
    });
    const q2 = BullModule.registerQueue({
      name: SUPPRESSION_EXPORT_QUEUE_NAME,
    });
    return {
      module: QueueModule,
      imports: [q1, q2],
      exports: [q1, q2],
    };
  }

  static registerOutboundWebhookQueue(): DynamicModule {
    const q = BullModule.registerQueue({
      name: OUTBOUND_WEBHOOK_QUEUE_NAME,
      defaultJobOptions: {
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 10000,
        },
      },
    });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }

  static registerOutboundWebhookDlq(): DynamicModule {
    const q = BullModule.registerQueue({ name: OUTBOUND_WEBHOOK_DLQ_NAME });
    return {
      module: QueueModule,
      imports: [q],
      exports: [q],
    };
  }
}
