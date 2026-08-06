import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { AutomationController } from './automation.controller';
import { AutomationService } from './automation.service';
import { TriggerResolver } from './engine/trigger-resolver';
import { ContactTriggerListener } from './engine/listeners/contact-trigger.listener';
import { CampaignTriggerListener } from './engine/listeners/campaign-trigger.listener';
import { TrackingTriggerListener } from './engine/listeners/tracking-trigger.listener';
import { ManualTriggerListener } from './engine/listeners/manual-trigger.listener';

@Module({
  imports: [
    QueueModule.registerAutomationQueue(),
  ],
  controllers: [AutomationController],
  providers: [
    AutomationService,
    TriggerResolver,
    ContactTriggerListener,
    CampaignTriggerListener,
    TrackingTriggerListener,
    ManualTriggerListener,
  ],
  exports: [
    AutomationService,
    TriggerResolver,
    ContactTriggerListener,
    CampaignTriggerListener,
    TrackingTriggerListener,
    ManualTriggerListener,
  ],
})
export class AutomationModule {}
