import { Module } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { SegmentsModule } from '../segments/segments.module';
import { QueueModule } from '@repo/queue';

@Module({
  imports: [
    SegmentsModule,
    QueueModule.registerEmailQueue(),
    QueueModule.registerCampaignQueue(),
  ],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  exports: [CampaignsService],
})
export class CampaignsModule {}
