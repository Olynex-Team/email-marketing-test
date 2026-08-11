import { Module } from '@nestjs/common';
import { OutboundWebhooksService } from './outbound-webhooks.service';
import { OutboundWebhooksController } from './outbound-webhooks.controller';
import { QueueModule } from '@repo/queue';
import { OutboundWebhookDispatcherService } from './outbound-webhook.dispatcher';

@Module({
  imports: [QueueModule.registerOutboundWebhookQueue()],
  controllers: [OutboundWebhooksController],
  providers: [OutboundWebhooksService, OutboundWebhookDispatcherService],
  exports: [OutboundWebhooksService, OutboundWebhookDispatcherService],
})
export class OutboundWebhooksModule {}
