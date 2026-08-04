import { Module } from '@nestjs/common';
import { SenderIdentitiesController } from './sender-identities.controller';
import { SenderIdentitiesService } from './sender-identities.service';

@Module({
  controllers: [SenderIdentitiesController],
  providers: [SenderIdentitiesService],
  exports: [SenderIdentitiesService],
})
export class SenderIdentitiesModule {}
