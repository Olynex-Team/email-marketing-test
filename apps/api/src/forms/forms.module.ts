import { Module } from '@nestjs/common';
import { FormsService } from './forms.service';
import { FormsController } from './forms.controller';
import { PublicFormsController } from './public-forms.controller';

import { QueueModule } from '@repo/queue';
import { EmailModule } from '@repo/email';
import { AutomationModule } from '../automation/automation.module';
import { EmailProvidersModule } from '../email-providers/email-providers.module';
import { DomainsModule } from '../domains/domains.module';

@Module({
  imports: [
    QueueModule.registerTrackingQueue(),
    EmailModule.forRoot(),
    AutomationModule,
    EmailProvidersModule,
    DomainsModule,
  ],
  controllers: [FormsController, PublicFormsController],
  providers: [FormsService],
  exports: [FormsService],
})
export class FormsModule {}
