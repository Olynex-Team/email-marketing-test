import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MaintenanceGuard } from './common/guards/maintenance.guard';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ContactsModule } from './contacts/contacts.module';
import { ListsModule } from './lists/lists.module';
import { TagsModule } from './tags/tags.module';
import { SegmentsModule } from './segments/segments.module';
import { FormsModule } from './forms/forms.module';
import { TemplatesModule } from './templates/templates.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { EmailProvidersModule } from './email-providers/email-providers.module';
import { SenderIdentitiesModule } from './sender-identities/sender-identities.module';
import { TrackingModule } from './tracking/tracking.module';
import { ReportsModule } from './reports/reports.module';
import { AutomationModule } from './automation/automation.module';
import { SettingsModule } from './settings/settings.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { OutboundWebhooksModule } from './outbound-webhooks/outbound-webhooks.module';
import { InboxTrackingModule } from './inbox-tracking/inbox-tracking.module';
import { SuppressionsModule } from './suppressions/suppressions.module';
import { LandingPagesModule } from './landing-pages/landing-pages.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { PublicApiModule } from './public-api/public-api.module';
import { DomainsModule } from './domains/domains.module';
import { TransactionalEmailsModule } from './transactional-emails/transactional-emails.module';
import { UsageModule } from './usage/usage.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { UnsubscribeModule } from './unsubscribe/unsubscribe.module';
import { BillingModule } from './billing/billing.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { QueueModule } from '@repo/queue';

import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 10,
      },
    ]),
    AuthModule,
    DashboardModule,
    ContactsModule,
    ListsModule,
    TagsModule,
    SegmentsModule,
    FormsModule,
    TemplatesModule,
    CampaignsModule,
    EmailProvidersModule,
    SenderIdentitiesModule,
    TrackingModule,
    ReportsModule,
    AutomationModule,
    SettingsModule,
    WebhooksModule,
    OutboundWebhooksModule,
    InboxTrackingModule,
    SuppressionsModule,
    LandingPagesModule,
    ApiKeysModule,
    PublicApiModule,
    DomainsModule,
    TransactionalEmailsModule,
    UsageModule,
    AnalyticsModule,
    UnsubscribeModule,
    BillingModule,
    WorkspacesModule,
    QueueModule.forRoot(), // Initializes BullMQ with Redis globally for the API
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: MaintenanceGuard,
    },
  ],
})
export class AppModule {}
