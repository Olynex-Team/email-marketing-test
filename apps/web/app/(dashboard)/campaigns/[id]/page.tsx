import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Megaphone,
  Calendar,
  Clock,
  Users,
  LayoutTemplate,
  CheckCircle2,
  FileText,
  Send,
  ArrowRight,
  Info,
  BarChart3,
  History,
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@repo/ui/components/card';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@repo/ui/components/tabs';
import {
  getCampaignOverview,
  getCampaignEvents,
  getCampaignRecipients,
} from '../../../../lib/actions/campaigns';
import { CampaignHeaderActions } from './components/campaign-header-actions';
import { CampaignProgressCard } from './components/campaign-progress-card';
import { CampaignRecipientsList } from './components/campaign-recipients-list';
import { CampaignEventsTimeline } from './components/campaign-events-timeline';
import { CAMPAIGN_STATUS_COLORS, CAMPAIGN_STATUS_LABELS } from '../utils';
import type {
  CampaignOverviewData,
  CampaignEventsResponse,
  CampaignRecipientsResponse,
  Campaign,
} from '../types';

export const metadata = {
  title: 'Campaign Details & Operations | Olynex',
  description:
    'View and manage email campaign operations, delivery, and history.',
};

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [overviewRes, eventsRes, recipientsRes] = await Promise.all([
    getCampaignOverview(id),
    getCampaignEvents(id),
    getCampaignRecipients(id, { page: 1, limit: 20 }),
  ]);

  if (!overviewRes.success || !overviewRes.data) {
    notFound();
  }

  const overview: CampaignOverviewData = overviewRes.data;
  const initialEvents: CampaignEventsResponse = eventsRes.data || {
    data: [],
    total: 0,
  };
  const initialRecipients: CampaignRecipientsResponse = recipientsRes.data || {
    data: [],
    meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
  };

  const campaignForHeader: Campaign = {
    id: overview.id,
    name: overview.name,
    description: overview.description,
    status: overview.status,
    scheduledAt: overview.scheduledAt,
    sentAt: overview.sentAt,
    createdAt: overview.createdAt,
    updatedAt: overview.updatedAt,
    audience: overview.audience,
    audienceSnapshot: overview.audienceSnapshot,
  };

  const showDeliveryProgress =
    overview.status !== 'DRAFT' &&
    overview.status !== 'READY' &&
    overview.status !== 'ARCHIVED';

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-16">
      {/* Top Back Link and Action Controls */}
      <div className="flex items-center justify-between">
        <Link
          href="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Campaigns
        </Link>
        <CampaignHeaderActions campaign={campaignForHeader} />
      </div>

      {/* Campaign Summary Header Card */}
      <Card className="shadow-xs border bg-card">
        <CardHeader className="pb-4 pt-5 px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary mt-0.5">
                <Megaphone className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle className="text-xl font-bold tracking-tight">
                    {overview.name}
                  </CardTitle>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${CAMPAIGN_STATUS_COLORS[overview.status] || ''}`}
                  >
                    {CAMPAIGN_STATUS_LABELS[overview.status] || overview.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  ID:{' '}
                  <span className="font-mono text-[11px]">{overview.id}</span>
                </p>
              </div>
            </div>

            {/* Timestamps */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 sm:pt-0 border-t sm:border-t-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Created
                </span>
                <span className="text-foreground font-medium text-[11px]">
                  {new Date(overview.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated
                </span>
                <span className="text-foreground font-medium text-[11px]">
                  {new Date(overview.updatedAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tabs Navigation */}
      <Tabs defaultValue="overview" className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-3 max-w-md bg-muted/60 p-1">
          <TabsTrigger
            value="overview"
            className="text-sm flex items-center gap-1.5"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger
            value="recipients"
            className="text-sm flex items-center gap-1.5"
          >
            <Users className="h-3.5 w-3.5" />
            <span>Recipients</span>
          </TabsTrigger>
          <TabsTrigger
            value="timeline"
            className="text-sm flex items-center gap-1.5"
          >
            <History className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-6 mt-0">
          {/* Live Progress Card (if sending/queued/completed/failed/paused) */}
          {showDeliveryProgress && (
            <CampaignProgressCard
              initialData={overview}
              campaignId={overview.id}
            />
          )}

          {/* Grid: Campaign Information & Workflow Progression */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Details Information */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="shadow-xs border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">
                    Campaign Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block mb-1">
                      Internal Name
                    </span>
                    <span className="font-medium text-foreground text-base">
                      {overview.name}
                    </span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block mb-1">
                      Description
                    </span>
                    {overview.description ? (
                      <p className="text-foreground bg-muted/40 p-3 rounded-lg border leading-relaxed">
                        {overview.description}
                      </p>
                    ) : (
                      <span className="text-muted-foreground/70 italic">
                        No internal description provided.
                      </span>
                    )}
                  </div>

                  {overview.content && (
                    <div className="pt-3 border-t space-y-3">
                      <span className="text-muted-foreground block font-semibold">
                        Content Snapshot
                      </span>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-muted-foreground block text-[11px]">
                            Subject Line
                          </span>
                          <span className="font-medium text-foreground">
                            {overview.content.subject || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[11px]">
                            Editor Mode
                          </span>
                          <span className="font-medium text-foreground">
                            {overview.content.editorMode === 'BUILDER'
                              ? 'Visual Drag-and-Drop'
                              : 'Custom HTML'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                    <div>
                      <span className="text-muted-foreground block mb-1">
                        Status
                      </span>
                      <span className="font-medium text-foreground">
                        {CAMPAIGN_STATUS_LABELS[overview.status]}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-1">
                        Target Audience
                      </span>
                      <span className="font-medium text-foreground">
                        {overview.audienceSnapshot
                          ? `${overview.audienceSnapshot.recipientCount} Recipients`
                          : 'Not configured yet'}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick CTA to Wizard */}
              <Card className="shadow-xs border bg-primary/5 border-primary/20">
                <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-base font-semibold text-foreground flex items-center gap-1.5">
                      <Megaphone className="h-4 w-4 text-primary" />
                      <span>Configure Campaign in Wizard</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Step through Audience, Email Template design, Pre-flight
                      checks, and Delivery.
                    </p>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    className="shrink-0 text-sm shadow-xs"
                  >
                    <Link href={`/campaigns/${overview.id}/wizard`}>
                      Launch Wizard
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Right 1 Col: Lifecycle Progress Stepper */}
            <div className="space-y-6">
              <Card className="shadow-xs border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">
                    Setup Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                    {/* Step 1 */}
                    <div className="relative flex items-start gap-3">
                      <div className="absolute -left-6 top-0.5 rounded-full bg-emerald-500 text-white p-0.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold block text-foreground">
                          1. Details &amp; Name
                        </span>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          Configured
                        </span>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 rounded-full p-0.5 ${
                          overview.audienceSnapshot
                            ? 'bg-emerald-500 text-white'
                            : 'bg-muted border text-muted-foreground'
                        }`}
                      >
                        {overview.audienceSnapshot ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Users className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <span
                          className={`text-sm font-medium block ${
                            overview.audienceSnapshot
                              ? 'text-foreground font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          2. Audience Selection
                        </span>
                        <span
                          className={`text-[11px] ${
                            overview.audienceSnapshot
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-muted-foreground/70'
                          }`}
                        >
                          {overview.audienceSnapshot
                            ? `${overview.audienceSnapshot.recipientCount} Recipients`
                            : 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 rounded-full p-0.5 ${
                          overview.content
                            ? 'bg-emerald-500 text-white'
                            : 'bg-muted border text-muted-foreground'
                        }`}
                      >
                        {overview.content ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <LayoutTemplate className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <span
                          className={`text-sm font-medium block ${
                            overview.content
                              ? 'text-foreground font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          3. Template &amp; Design
                        </span>
                        <span
                          className={`text-[11px] ${
                            overview.content
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-muted-foreground/70'
                          }`}
                        >
                          {overview.content
                            ? `${overview.content.editorMode === 'BUILDER' ? 'Visual Builder' : 'HTML Code'} (v${overview.content.templateVersion || 1})`
                            : 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Step 4 */}
                    <div className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 rounded-full p-0.5 ${
                          overview.status !== 'DRAFT'
                            ? 'bg-emerald-500 text-white'
                            : 'bg-muted border text-muted-foreground'
                        }`}
                      >
                        {overview.status !== 'DRAFT' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <FileText className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <span className="text-sm font-medium block text-foreground">
                          4. Pre-Flight Review
                        </span>
                        <span className="text-[11px] text-muted-foreground/70">
                          {overview.status !== 'DRAFT' ? 'Reviewed' : 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Step 5 */}
                    <div className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 rounded-full p-0.5 ${
                          overview.status === 'COMPLETED' ||
                          overview.status === 'SENT'
                            ? 'bg-emerald-500 text-white'
                            : overview.status === 'SENDING' ||
                                overview.status === 'QUEUED'
                              ? 'bg-sky-500 text-white'
                              : 'bg-muted border text-muted-foreground'
                        }`}
                      >
                        {overview.status === 'COMPLETED' ||
                        overview.status === 'SENT' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <span className="text-sm font-medium block text-foreground">
                          5. Delivery &amp; Scheduling
                        </span>
                        <span className="text-[11px] text-muted-foreground/70">
                          {CAMPAIGN_STATUS_LABELS[overview.status]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Info className="h-3.5 w-3.5 text-primary" />
                      <span>Audience snapshotting active.</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Recipients */}
        <TabsContent value="recipients" className="mt-0">
          <CampaignRecipientsList
            campaignId={overview.id}
            initialData={initialRecipients}
          />
        </TabsContent>

        {/* Tab 3: Timeline */}
        <TabsContent value="timeline" className="mt-0">
          <CampaignEventsTimeline
            campaignId={overview.id}
            initialEvents={initialEvents.data}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
