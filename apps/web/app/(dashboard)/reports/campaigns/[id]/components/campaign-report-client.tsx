"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  ChevronLeft,
  Users,
  CheckCircle2,
  Eye,
  MousePointer,
  AlertTriangle,
  Mail,
  Server,
  Calendar,
  Layers,
} from "lucide-react";
import { MetricCard } from "../../../components/metric-card";
import { DeliveryChart } from "../../../components/delivery-chart";
import { StatusBreakdownChart } from "../../../components/status-breakdown-chart";
import { LiveProgressBar } from "../../../components/live-progress-bar";
import { RecipientActivityTable } from "../../../components/recipient-activity-table";
import { LinkAnalyticsTable } from "../../../components/link-analytics-table";
import { ReportExportButton } from "../../../components/report-export-button";
import { getCampaignRecipientsActivity } from "../../../../../../lib/actions/reports";
import type {
  CampaignReportDetailResponse,
  RecipientActivityResponse,
  RecipientActivityQuery,
  LinkAnalyticsResponse,
} from "@repo/validation";

interface CampaignReportClientProps {
  campaignId: string;
  reportDetail: CampaignReportDetailResponse;
  recipientsData: RecipientActivityResponse;
  linkData: LinkAnalyticsResponse | null;
}

export function CampaignReportClient({
  campaignId,
  reportDetail,
  recipientsData: initialRecipients,
  linkData,
}: CampaignReportClientProps) {
  const router = useRouter();
  const [recipients, setRecipients] =
    useState<RecipientActivityResponse>(initialRecipients);
  const [recipientsLoading, setRecipientsLoading] = useState(false);

  const campaign = reportDetail.campaign;

  const handleFetchRecipientsPage = async (params: RecipientActivityQuery) => {
    setRecipientsLoading(true);
    try {
      const res = await getCampaignRecipientsActivity(campaignId, params);
      if (res.success && res.data) {
        setRecipients(res.data);
      }
    } catch (err) {
      console.error("Failed to load recipients page", err);
    } finally {
      setRecipientsLoading(false);
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case "COMPLETED":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            Completed
          </Badge>
        );
      case "SENDING":
        return (
          <Badge
            variant="outline"
            className="border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400 animate-pulse"
          >
            Sending
          </Badge>
        );
      case "FAILED":
        return (
          <Badge
            variant="outline"
            className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
          >
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="capitalize">
            {s.toLowerCase()}
          </Badge>
        );
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-12">
      {/* Back link & Actions Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <Link href="/reports">
            <ChevronLeft className="h-4 w-4" />
            Back to Reports Dashboard
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <ReportExportButton
            campaignId={campaignId}
            campaignName={campaign.name}
          />
          <Button variant="outline" size="sm" asChild className="text-sm h-9">
            <Link href={`/campaigns/${campaignId}`}>View Campaign Details</Link>
          </Button>
        </div>
      </div>

      {/* Campaign Title & Metadata Banner */}
      <div className="rounded-xl border border-border/60 bg-card/60 p-6 backdrop-blur-sm shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {campaign.name}
              </h1>
              {getStatusBadge(campaign.status)}
            </div>
            {campaign.subject && (
              <p className="text-base text-muted-foreground">
                <span className="font-medium text-foreground">Subject: </span>
                {campaign.subject}
              </p>
            )}
          </div>
        </div>

        {/* Sender & Provider info strip */}
        <div className="flex flex-wrap items-center gap-6 border-t border-border/50 pt-4 text-sm text-muted-foreground">
          {campaign.senderIdentity && (
            <div className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-primary" />
              <span>
                From:{" "}
                <strong className="text-foreground">
                  {campaign.senderIdentity.name}
                </strong>{" "}
                ({campaign.senderIdentity.email})
              </span>
            </div>
          )}

          {campaign.provider && (
            <div className="flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-indigo-500" />
              <span>
                Provider:{" "}
                <strong className="text-foreground">
                  {campaign.provider.name}
                </strong>{" "}
                ({campaign.provider.type})
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              Dispatched:{" "}
              <strong className="text-foreground">
                {campaign.sentAt
                  ? new Date(campaign.sentAt).toLocaleString()
                  : "Not sent yet"}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Live Dispatch Progress (for live campaigns) */}
      {(campaign.status === "SENDING" || campaign.status === "QUEUED") && (
        <LiveProgressBar
          campaignId={campaignId}
          onComplete={() => router.refresh()}
        />
      )}

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          title="Recipients"
          value={campaign.totalRecipients.toLocaleString()}
          icon={Users}
          colorClass="text-indigo-500 bg-indigo-500/10"
        />
        <MetricCard
          title="Delivered"
          value={campaign.deliveredCount.toLocaleString()}
          subtitle={`${campaign.deliveryRate}% delivered`}
          icon={CheckCircle2}
          colorClass="text-emerald-500 bg-emerald-500/10"
          badge={{
            text: `${campaign.deliveryRate}%`,
            variant: campaign.deliveryRate >= 95 ? "success" : "default",
          }}
        />
        <MetricCard
          title="Open Rate"
          value={`${campaign.openRate}%`}
          subtitle={`${campaign.openedCount.toLocaleString()} unique opens`}
          icon={Eye}
          colorClass="text-sky-500 bg-sky-500/10"
          badge={{
            text: `${campaign.openRate}%`,
            variant: "info",
          }}
        />
        <MetricCard
          title="Click Rate"
          value={`${campaign.clickRate}%`}
          subtitle={`${campaign.clickedCount.toLocaleString()} clicks`}
          icon={MousePointer}
          colorClass="text-violet-500 bg-violet-500/10"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${campaign.bounceRate}%`}
          subtitle={`${campaign.bouncedCount.toLocaleString()} bounces`}
          icon={AlertTriangle}
          colorClass="text-rose-500 bg-rose-500/10"
          badge={{
            text: campaign.bounceRate < 2 ? "Healthy" : "High",
            variant: campaign.bounceRate < 2 ? "success" : "destructive",
          }}
        />
        <MetricCard
          title="Unsubscribed"
          value={campaign.unsubscribedCount.toLocaleString()}
          subtitle={`${campaign.unsubscribeRate}% of delivered`}
          icon={Layers}
          colorClass="text-slate-500 bg-slate-500/10"
        />
      </div>

      {/* Visual Analytics Grid: Delivery Timeseries + Status Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DeliveryChart
            data={reportDetail.timeseries}
            title="Campaign Delivery Timeline"
            description="Hourly / daily event timeline for this campaign"
          />
        </div>
        <div>
          <StatusBreakdownChart
            statusBreakdown={reportDetail.statusBreakdown}
            totalRecipients={campaign.totalRecipients}
          />
        </div>
      </div>

      {/* Tracked Link Analytics */}
      <LinkAnalyticsTable data={linkData} />

      {/* Recipient Activity & Audit Log Section */}
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Recipient Activity & Audit Stream
          </h3>
          <p className="text-sm text-muted-foreground">
            Complete recipient delivery statuses, failure reasons, and tracking
            event histories.
          </p>
        </div>

        <RecipientActivityTable
          campaignId={campaignId}
          initialData={recipients}
          onFetchPage={handleFetchRecipientsPage}
          loading={recipientsLoading}
        />
      </div>
    </div>
  );
}
