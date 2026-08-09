import { Module } from '@nestjs/common';
import { DomainsService } from './domains.service';
import { DomainsController } from './domains.controller';
import { DnsResolverService } from './dns-resolver.service';
import { DnsVerificationService } from './dns-verification.service';

import { EmailProvidersModule } from '../email-providers/email-providers.module';

@Module({
  imports: [EmailProvidersModule],
  controllers: [DomainsController],
  providers: [DomainsService, DnsResolverService, DnsVerificationService],
  exports: [DomainsService],
})
export class DomainsModule {}
