import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { TrackingModule } from '../tracking/tracking.module';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { AwsSesWebhookHandler } from './handlers/aws-ses.handler';
import { PostmarkWebhookHandler } from './handlers/postmark.handler';
import { ResendWebhookHandler } from './handlers/resend.handler';
import { ProviderMessageResolver } from './resolvers/provider-message-resolver.service';
import { WebhookReplayCacheService } from './services/webhook-replay-cache.service';
import { WebhookMetricsService } from './services/webhook-metrics.service';

@Module({
  imports: [
    TrackingModule,
    QueueModule.registerWebhookQueue(),
    QueueModule.registerWebhookDlq(),
  ],
  controllers: [WebhooksController],
  providers: [
    WebhooksService,
    AwsSesWebhookHandler,
    PostmarkWebhookHandler,
    ResendWebhookHandler,
    ProviderMessageResolver,
    WebhookReplayCacheService,
    WebhookMetricsService,
  ],
  exports: [WebhooksService, WebhookMetricsService, ProviderMessageResolver],
})
export class WebhooksModule {}
