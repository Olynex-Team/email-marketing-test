import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { SummaryCards } from "../../../components/pages/dashboard/SummaryCards";
import { TransactionalSummary } from "../../../components/pages/dashboard/TransactionalSummary";
import { QuickActions } from "../../../components/pages/dashboard/QuickActions";
import { RecentCampaigns } from "../../../components/pages/dashboard/RecentCampaigns";
import { RecentContacts } from "../../../components/pages/dashboard/RecentContacts";
import { DashboardCharts } from "../../../components/pages/dashboard/DashboardCharts";
import { PageHeader } from "../../../components/ui/PageHeader";
import { serverFetch } from "../../../lib/api/server";
import type { DashboardOverviewResponse } from "@repo/validation";

interface DashboardSummary {
  totalContacts: number;
  totalLists: number;
  totalCampaigns: number;
  emailsSent: number;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  sentAt: string | null;
}

interface DashboardContact {
  id: string;
  name: string;
  email: string;
  dateAdded: string;
}

export default async function DashboardPage() {
  let summary: DashboardSummary | null = null;
  let campaigns: Campaign[] = [];
  let contacts: DashboardContact[] = [];
  let transactionalMetrics: any = null;
  let quota: any = null;
  let reportsOverview: DashboardOverviewResponse | null = null;
  let error: string | null = null;

  try {
    [summary, campaigns, contacts, transactionalMetrics, quota, reportsOverview] =
      await Promise.all([
        serverFetch<DashboardSummary>("/dashboard/summary", {
          revalidate: 60,
          tags: ["dashboard-summary"],
        }),
        serverFetch<Campaign[]>("/dashboard/recent-campaigns", {
          revalidate: 60,
          tags: ["dashboard-campaigns"],
        }),
        serverFetch<DashboardContact[]>("/dashboard/recent-contacts", {
          revalidate: 60,
          tags: ["dashboard-contacts"],
        }),
        serverFetch<any>("/analytics/transactional", {
          revalidate: 60,
          tags: ["dashboard-transactional-metrics"],
        }),
        serverFetch<any>("/usage/quota", {
          revalidate: 60,
          tags: ["dashboard-quota"],
        }),
        serverFetch<DashboardOverviewResponse>(
          "/reports/dashboard?dateRange=30d",
          {
            revalidate: 60,
            tags: ["dashboard-reports-overview"],
          },
        ).catch(() => null),
      ]);

    if (!Array.isArray(campaigns)) campaigns = [];
    if (!Array.isArray(contacts)) contacts = [];
  } catch (err) {
    console.error("Failed to load dashboard data:", err);
    error = "Failed to load dashboard data. Please try again.";
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-[1380px]">
        <div className="rounded-lg border border-destructive/20 bg-destructive-subtle p-4 text-sm text-destructive-text">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-6 pb-8">
      <PageHeader
        title="Dashboard"
        description="Workspace overview, transactional delivery health, and recent campaign activity."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/reports">View Reports</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/campaigns?action=new">
                <Plus className="size-4" />
                New Campaign
              </Link>
            </Button>
          </>
        }
      />

      {summary && <SummaryCards data={summary} />}
      <TransactionalSummary metrics={transactionalMetrics} quota={quota} />

      <DashboardCharts initialOverview={reportsOverview} />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          <RecentCampaigns campaigns={campaigns} />
          <RecentContacts contacts={contacts} />
        </div>
        <div className="flex flex-col gap-6">
          <QuickActions />
        </div>
      </div>
    </div>
  );
}
