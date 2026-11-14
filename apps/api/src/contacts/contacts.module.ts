import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { QueueModule } from '@repo/queue';
import { AutomationModule } from '../automation/automation.module';

@Module({
  imports: [
    QueueModule.registerContactsQueue(),
    QueueModule.registerContactsExportQueue(),
    AutomationModule,
  ],
  controllers: [ContactsController],
  providers: [ContactsService],
  exports: [ContactsService],
})
export class ContactsModule {}
