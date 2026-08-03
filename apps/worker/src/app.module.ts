import { Module } from "@nestjs/common";
import { QueueModule } from "@repo/queue";
import { EmailWorker } from "./email/email.worker";
import { ContactsWorker } from "./contacts/contacts.worker";
import { ContactsExportWorker } from "./contacts/contacts-export.worker";

@Module({
  imports: [
    QueueModule.forRoot(), // Initializes BullMQ with Redis
    QueueModule.registerEmailQueue(),
    QueueModule.registerContactsQueue(),
    QueueModule.registerContactsExportQueue(),
  ],
  providers: [EmailWorker, ContactsWorker, ContactsExportWorker],
})
export class AppModule {}
