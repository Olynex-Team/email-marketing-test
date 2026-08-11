import React from "react";
import {
  getReportsDashboard,
  getCampaignReportsList,
} from "../../../lib/actions/reports";
import { ReportsDashboardClient } from "./components/reports-dashboard-client";
import type {
  DashboardOverviewResponse,
  CampaignReportsListResponse,
  DateRangePreset,
} from "@repo/validation";

export const metadata = {
  title: "Reports & Analytics | Olynex",
  description:
    "Track delivery, opens, clicks, and bounces across your email campaigns.",
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolved = await searchParams;
  const rawDateRange = (resolved.dateRange as string) || "30d";
  const dateRange: DateRangePreset = [
    "today",
    "7d",
    "30d",
    "90d",
    "12m",
    "all",
    "custom",
  ].includes(rawDateRange)
    ? (rawDateRange as DateRangePreset)
    : "30d";
  const page = Number(resolved.page) || 1;
  const search = (resolved.search as string) || "";
  const status = (resolved.status as string) || "";

  const [overviewResult, campaignsResult] = await Promise.all([
    getReportsDashboard({ dateRange }),
    getCampaignReportsList({
      dateRange,
      page,
      limit: 10,
      search: search || undefined,
      status: status || undefined,
    }),
  ]);

  const overviewData: DashboardOverviewResponse =
    overviewResult.success && overviewResult.data
      ? overviewResult.data
      : {
          metrics: {
            totalCampaignsSent: 0,
            totalRecipients: 0,
            deliveredCount: 0,
            failedCount: 0,
            openedCount: 0,
            clickedCount: 0,
            bouncedCount: 0,
            complainedCount: 0,
            unsubscribedCount: 0,
            deliveryRate: 0,
            openRate: 0,
            clickRate: 0,
            bounceRate: 0,
            complaintRate: 0,
            unsubscribeRate: 0,
          },
          timeseries: [],
          recentCampaigns: [],
        };

  const campaignsData: CampaignReportsListResponse =
    campaignsResult.success && campaignsResult.data
      ? campaignsResult.data
      : {
          items: [],
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">
          Reports & Analytics
        </h1>
        <p className="text-muted-foreground text-base">
          Deep delivery analytics, engagement intelligence, and campaign
          performance reports.
        </p>
      </div>

      <ReportsDashboardClient
        overviewData={overviewData}
        campaignsData={campaignsData}
        initialDateRange={dateRange}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
