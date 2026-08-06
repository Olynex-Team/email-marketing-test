import { Module } from "@nestjs/common";
import { QueueModule } from "@repo/queue";
import { EmailModule } from "@repo/email";
import { EmailWorker } from "./email/email.worker";
import { ContactsWorker } from "./contacts/contacts.worker";
import { ContactsExportWorker } from "./contacts/contacts-export.worker";
import { CampaignWorker } from "./campaign/campaign.worker";
import { AutomationWorker } from "./automation/automation.worker";
import { WebhookWorker } from "./webhook/webhook.worker";

@Module({
  imports: [
    QueueModule.forRoot(), // Initializes BullMQ with Redis
    QueueModule.registerEmailQueue(),
    QueueModule.registerCampaignQueue(),
    QueueModule.registerContactsQueue(),
    QueueModule.registerContactsExportQueue(),
    QueueModule.registerAutomationQueue(),
    QueueModule.registerWebhookQueue(),
    QueueModule.registerWebhookDlq(),
    EmailModule.forRoot(), // Initializes email service with stub provider
  ],
  providers: [
    EmailWorker,
    ContactsWorker,
    ContactsExportWorker,
    CampaignWorker,
    AutomationWorker,
    WebhookWorker,
  ],
})
export class AppModule {}
