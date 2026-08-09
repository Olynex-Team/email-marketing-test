import { Module } from '@nestjs/common';
import { LandingPagesService } from './landing-pages.service';
import { LandingPagesController } from './landing-pages.controller';
import { PublicLandingPagesController } from './public-landing-pages.controller';
import { ThrottlerModule } from '@nestjs/throttler';
import { QueueModule } from '@repo/queue';
import { FormsModule } from '../forms/forms.module'; // Import to use FormsService

@Module({
  imports: [
    QueueModule.registerTrackingQueue(),
    FormsModule,
  ],
  controllers: [LandingPagesController, PublicLandingPagesController],
  providers: [LandingPagesService],
  exports: [LandingPagesService],
})
export class LandingPagesModule {}
