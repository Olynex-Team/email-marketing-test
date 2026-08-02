import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { QueueModule } from '@repo/queue';

@Module({
  imports: [
    QueueModule.registerContactsQueue(),
    QueueModule.registerContactsExportQueue(),
  ],
  controllers: [ContactsController],
  providers: [ContactsService],
  exports: [ContactsService],
})
export class ContactsModule {}
