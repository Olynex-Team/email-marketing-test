import { Module } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { SegmentsModule } from '../segments/segments.module';
import { QueueModule } from '@repo/queue';
import { DomainsModule } from '../domains/domains.module';
import { SenderIdentitiesModule } from '../sender-identities/sender-identities.module';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [
    SegmentsModule,
    QueueModule.registerEmailQueue(),
    QueueModule.registerCampaignQueue(),
    DomainsModule,
    SenderIdentitiesModule,
    UsageModule,
  ],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  exports: [CampaignsService],
})
export class CampaignsModule {}
