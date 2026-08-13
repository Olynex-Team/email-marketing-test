import { Module } from "@nestjs/common";
import { QueueModule } from "@repo/queue";
import { EmailModule } from "@repo/email";
import { EmailWorker } from "./email/email.worker";
import { CampaignEmailWorker } from "./email/campaign-email.worker";
import { ContactsWorker } from "./contacts/contacts.worker";
import { ContactsExportWorker } from "./contacts/contacts-export.worker";
import { CampaignWorker } from "./campaign/campaign.worker";
import { AutomationWorker } from "./automation/automation.worker";
import { WebhookWorker } from "./webhook/webhook.worker";
import { TrackingWorker } from "./tracking/tracking.worker";
import { SuppressionImportWorker } from "./suppressions/suppression-import.worker";
import { SuppressionExportWorker } from "./suppressions/suppression-export.worker";
import { TriggerResolver } from "./automation/engine/trigger-resolver";
import { TrackingTriggerListener } from "./automation/engine/listeners/tracking-trigger.listener";
import { ContactTriggerListener } from "./automation/engine/listeners/contact-trigger.listener";
import { CampaignTriggerListener } from "./automation/engine/listeners/campaign-trigger.listener";
import { ManualTriggerListener } from "./automation/engine/listeners/manual-trigger.listener";
import { OutboundWebhookWorker } from "./outbound-webhook/outbound-webhook.worker";
import { OutboundWebhookDispatcherService } from "./outbound-webhook/outbound-webhook.dispatcher";
import { TransactionalEmailSweeperService } from "./email/transactional-email-sweeper.service";

@Module({
  imports: [
    QueueModule.forRoot(), // Initializes BullMQ with Redis
    QueueModule.registerEmailQueue(),
    QueueModule.registerCampaignEmailQueue(),
    QueueModule.registerCampaignQueue(),
    QueueModule.registerContactsQueue(),
    QueueModule.registerContactsExportQueue(),
    QueueModule.registerAutomationQueue(),
    QueueModule.registerWebhookQueue(),
    QueueModule.registerWebhookDlq(),
    QueueModule.registerTrackingQueue(),
    QueueModule.registerSuppressionQueues(),
    QueueModule.registerOutboundWebhookQueue(),
    QueueModule.registerOutboundWebhookDlq(),
    EmailModule.forRoot(), // Initializes email service with stub provider
  ],
  providers: [
    EmailWorker,
    CampaignEmailWorker,
    ContactsWorker,
    ContactsExportWorker,
    CampaignWorker,
    AutomationWorker,
    WebhookWorker,
    TrackingWorker,
    SuppressionImportWorker,
    SuppressionExportWorker,
    TriggerResolver,
    TrackingTriggerListener,
    ContactTriggerListener,
    CampaignTriggerListener,
    ManualTriggerListener,
    OutboundWebhookWorker,
    OutboundWebhookDispatcherService,
    TransactionalEmailSweeperService,
  ],
})
export class AppModule {}
