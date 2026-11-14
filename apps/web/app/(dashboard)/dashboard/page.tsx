import { SummaryCards } from "../../../components/pages/dashboard/SummaryCards";
import { TransactionalSummary } from "../../../components/pages/dashboard/TransactionalSummary";
import { QuickActions } from "../../../components/pages/dashboard/QuickActions";
import { RecentCampaigns } from "../../../components/pages/dashboard/RecentCampaigns";
import { RecentContacts } from "../../../components/pages/dashboard/RecentContacts";
import { serverFetch } from "../../../lib/api/server";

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

/**
 * Dashboard page — Server Component (no 'use client').
 *
 * Data is fetched server-side during SSR. The page is pre-rendered
 * with real data before being sent to the browser, which means:
 * - Faster perceived load (no client-side fetch waterfall)
 * - Better SEO (content in initial HTML)
 * - Reduced client bundle size (no useState/useEffect/fetch code)
 *
 * The auth guard in the parent layout has already verified the session,
 * so these API calls are guaranteed to run in an authenticated context.
 *
 * Caching: Dashboard data revalidates every 60 seconds to balance
 * freshness with performance.
 */
export default async function DashboardPage() {
  let summary: DashboardSummary | null = null;
  let campaigns: Campaign[] = [];
  let contacts: DashboardContact[] = [];
  let transactionalMetrics: any = null;
  let quota: any = null;
  let error: string | null = null;

  try {
    [summary, campaigns, contacts, transactionalMetrics, quota] = await Promise.all([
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
    ]);

    // Ensure arrays are actually arrays (defensive against API envelope issues)
    if (!Array.isArray(campaigns)) campaigns = [];
    if (!Array.isArray(contacts)) contacts = [];
  } catch (err) {
    console.error("Failed to load dashboard data:", err);
    error = "Failed to load dashboard data. Please try again.";
  }

  if (error) {
    return (
      <div className="rounded-md bg-destructive/15 p-3 text-base text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {summary && <SummaryCards data={summary} />}
      <TransactionalSummary metrics={transactionalMetrics} quota={quota} />

      <div className="grid gap-6 md:grid-cols-[1fr_250px] lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-6 overflow-hidden">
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
