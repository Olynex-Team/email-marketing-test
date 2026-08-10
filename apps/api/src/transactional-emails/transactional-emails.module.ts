import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { DomainsModule } from '../domains/domains.module';
import { SenderIdentitiesModule } from '../sender-identities/sender-identities.module';
import { TransactionalEmailsService } from './transactional-emails.service';

@Module({
  imports: [
    QueueModule.registerEmailQueue(),
    DomainsModule,
    SenderIdentitiesModule,
  ],
  providers: [TransactionalEmailsService],
  exports: [TransactionalEmailsService],
})
export class TransactionalEmailsModule {}
