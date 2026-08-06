import { Module } from '@nestjs/common';
import { FormsService } from './forms.service';
import { FormsController } from './forms.controller';
import { PublicFormsController } from './public-forms.controller';
import { ThrottlerModule } from '@nestjs/throttler';

import { QueueModule } from '@repo/queue';
import { EmailModule } from '@repo/email';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10,
    }]),
    QueueModule.registerTrackingQueue(),
    EmailModule.forRoot(),
  ],
  controllers: [FormsController, PublicFormsController],
  providers: [FormsService],
  exports: [FormsService],
})
export class FormsModule {}
