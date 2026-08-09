import { Module } from '@nestjs/common';
import { SenderIdentitiesController } from './sender-identities.controller';
import { SenderIdentitiesService } from './sender-identities.service';
import { DomainsModule } from '../domains/domains.module';

@Module({
  imports: [DomainsModule],
  controllers: [SenderIdentitiesController],
  providers: [SenderIdentitiesService],
  exports: [SenderIdentitiesService],
})
export class SenderIdentitiesModule {}
