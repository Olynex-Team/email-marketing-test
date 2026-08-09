import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { InboxTrackingController } from './inbox-tracking.controller';
import { InboxTrackingService } from './services/inbox-tracking.service';
import { BotDetectorService } from './services/bot-detector.service';

@Module({
  imports: [QueueModule.registerTrackingQueue()],
  controllers: [InboxTrackingController],
  providers: [InboxTrackingService, BotDetectorService],
  exports: [InboxTrackingService],
})
export class InboxTrackingModule {}
