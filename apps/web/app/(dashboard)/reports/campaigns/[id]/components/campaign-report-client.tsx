"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import {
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
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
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

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 pb-12">
      <PageHeader
        backHref="/reports"
        backLabel="Back to Reports"
        title={campaign.name}
        description={
          campaign.subject ? (
            <>
              <span className="font-medium text-foreground">Subject: </span>
              {campaign.subject}
            </>
          ) : (
            "Campaign delivery and engagement analytics"
          )
        }
        badge={<StatusBadge status={campaign.status} />}
        actions={
          <>
            <ReportExportButton
              campaignId={campaignId}
              campaignName={campaign.name}
            />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/campaigns/${campaignId}`}>Campaign Details</Link>
            </Button>
          </>
        }
      />

      {/* Metadata strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-border bg-card px-5 py-3.5 text-xs text-muted-foreground shadow-xs">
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
            <Server className="h-3.5 w-3.5 text-primary" />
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
          <span className="tabular-nums">
            Dispatched:{" "}
            <strong className="text-foreground">
              {campaign.sentAt
                ? new Date(campaign.sentAt).toLocaleString()
                : "Not sent yet"}
            </strong>
          </span>
        </div>
      </div>

      {(campaign.status === "SENDING" || campaign.status === "QUEUED") && (
        <LiveProgressBar
          campaignId={campaignId}
          onComplete={() => router.refresh()}
        />
      )}

      {/* Primary KPI Cards (balanced 3-up desktop grid) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title="Recipients"
          value={campaign.totalRecipients.toLocaleString()}
          icon={Users}
          colorClass="text-primary bg-primary/10 border-primary/15"
        />
        <MetricCard
          title="Delivered"
          value={campaign.deliveredCount.toLocaleString()}
          subtitle={`${campaign.deliveryRate}% delivered`}
          icon={CheckCircle2}
          colorClass="text-success-text bg-success-subtle border-success/20"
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
          colorClass="text-info-text bg-info-subtle border-info/20"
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
          colorClass="text-info-text bg-info-subtle border-info/20"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${campaign.bounceRate}%`}
          subtitle={`${campaign.bouncedCount.toLocaleString()} bounces`}
          icon={AlertTriangle}
          colorClass="text-destructive-text bg-destructive-subtle border-destructive/20"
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
          colorClass="text-muted-foreground bg-muted border-border"
        />
      </div>

      {/* Visual Analytics Grid */}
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

      <LinkAnalyticsTable data={linkData} />

      <div className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Recipient Activity & Audit Stream
          </h3>
          <p className="text-xs text-muted-foreground">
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
