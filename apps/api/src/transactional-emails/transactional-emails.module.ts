import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { DomainsModule } from '../domains/domains.module';
import { SenderIdentitiesModule } from '../sender-identities/sender-identities.module';
import { TransactionalEmailsController } from './transactional-emails.controller';
import { TransactionalEmailsService } from './transactional-emails.service';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [
    QueueModule.registerEmailQueue(),
    DomainsModule,
    SenderIdentitiesModule,
    UsageModule,
  ],
  controllers: [TransactionalEmailsController],
  providers: [TransactionalEmailsService],
  exports: [TransactionalEmailsService],
})
export class TransactionalEmailsModule {}
