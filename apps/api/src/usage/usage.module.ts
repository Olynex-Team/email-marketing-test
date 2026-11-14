import { Module } from '@nestjs/common';
import { UsageService } from './usage.service';
import { CampaignUsageService } from './campaign-usage.service';
import { UsageController } from './usage.controller';

@Module({
  imports: [],
  controllers: [UsageController],
  providers: [UsageService, CampaignUsageService],
  exports: [UsageService, CampaignUsageService],
})
export class UsageModule {}
