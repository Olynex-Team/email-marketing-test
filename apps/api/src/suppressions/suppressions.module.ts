import { Module } from '@nestjs/common';
import { QueueModule } from '@repo/queue';
import { SuppressionsController } from './suppressions.controller';
import { SuppressionsService } from './services/suppressions.service';

@Module({
  imports: [QueueModule.registerSuppressionQueues()],
  controllers: [SuppressionsController],
  providers: [SuppressionsService],
  exports: [SuppressionsService],
})
export class SuppressionsModule {}
