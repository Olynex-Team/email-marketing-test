import { Module } from '@nestjs/common';
import { EmailProvidersController } from './email-providers.controller';
import { EmailProvidersService } from './email-providers.service';

@Module({
  controllers: [EmailProvidersController],
  providers: [EmailProvidersService],
  exports: [EmailProvidersService],
})
export class EmailProvidersModule {}
