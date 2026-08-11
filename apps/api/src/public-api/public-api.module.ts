import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ApiKeysModule } from '../api-keys/api-keys.module';
import { ContactsModule } from '../contacts/contacts.module';
import { ListsModule } from '../lists/lists.module';
import { TagsModule } from '../tags/tags.module';
import { SegmentsModule } from '../segments/segments.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { TemplatesModule } from '../templates/templates.module';
import { FormsModule } from '../forms/forms.module';
import { LandingPagesModule } from '../landing-pages/landing-pages.module';
import { ReportsModule } from '../reports/reports.module';
import { TrackingModule } from '../tracking/tracking.module';
import { SuppressionsModule } from '../suppressions/suppressions.module';
import { TransactionalEmailsModule } from '../transactional-emails/transactional-emails.module';
import { OutboundWebhooksModule } from '../outbound-webhooks/outbound-webhooks.module';

import { ContactsV1Controller } from './v1/contacts.v1.controller';
import { ListsV1Controller } from './v1/lists.v1.controller';
import { TagsV1Controller } from './v1/tags.v1.controller';
import { SegmentsV1Controller } from './v1/segments.v1.controller';
import { CampaignsV1Controller } from './v1/campaigns.v1.controller';
import { TemplatesV1Controller } from './v1/templates.v1.controller';
import { FormsV1Controller } from './v1/forms.v1.controller';
import { LandingPagesV1Controller } from './v1/landing-pages.v1.controller';
import { ReportsV1Controller } from './v1/reports.v1.controller';
import { TrackingV1Controller } from './v1/tracking.v1.controller';
import { SuppressionsV1Controller } from './v1/suppressions.v1.controller';
import { EmailsV1Controller } from './v1/emails.v1.controller';
import { OutboundWebhooksV1Controller } from './v1/outbound-webhooks.v1.controller';

import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { ScopesGuard } from '../auth/guards/scopes.guard';
import { PublicApiThrottlerGuard } from '../common/guards/public-api-throttler.guard';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { ApiUsageInterceptor } from '../common/interceptors/api-usage.interceptor';
import { PublicApiResponseInterceptor } from '../common/interceptors/public-api-response.interceptor';
import { PublicApiExceptionFilter } from '../common/filters/public-api-exception.filter';

@Module({
  imports: [
    ApiKeysModule,
    ContactsModule,
    ListsModule,
    TagsModule,
    SegmentsModule,
    CampaignsModule,
    TemplatesModule,
    FormsModule,
    LandingPagesModule,
    ReportsModule,
    TrackingModule,
    SuppressionsModule,
    TransactionalEmailsModule,
    OutboundWebhooksModule,
  ],
  controllers: [
    ContactsV1Controller,
    ListsV1Controller,
    TagsV1Controller,
    SegmentsV1Controller,
    CampaignsV1Controller,
    TemplatesV1Controller,
    FormsV1Controller,
    LandingPagesV1Controller,
    ReportsV1Controller,
    TrackingV1Controller,
    SuppressionsV1Controller,
    EmailsV1Controller,
    OutboundWebhooksV1Controller,
  ],
  providers: [
    ApiKeyGuard,
    ScopesGuard,
    PublicApiThrottlerGuard,
    IdempotencyInterceptor,
    ApiUsageInterceptor,
    PublicApiResponseInterceptor,
    PublicApiExceptionFilter,
  ],
  exports: [
    ApiKeyGuard,
    ScopesGuard,
  ],
})
export class PublicApiModule {}
