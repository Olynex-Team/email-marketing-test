"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Input } from "@repo/ui/components/input";
import { Button } from "@repo/ui/components/button";
import { Badge } from "@repo/ui/components/badge";
import {
  Send,
  Users,
  CheckCircle2,
  Eye,
  MousePointer,
  AlertTriangle,
  Search,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";
import { MetricCard } from "./metric-card";
import { DeliveryChart } from "./delivery-chart";
import type {
  DashboardOverviewResponse,
  CampaignReportsListResponse,
} from "@repo/validation";

interface ReportsDashboardClientProps {
  overviewData: DashboardOverviewResponse;
  campaignsData: CampaignReportsListResponse;
  initialDateRange: string;
  initialSearch: string;
  initialStatus: string;
}

export function ReportsDashboardClient({
  overviewData,
  campaignsData,
  initialDateRange,
  initialSearch,
  initialStatus,
}: ReportsDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [dateRange, setDateRange] = useState(initialDateRange || "30d");
  const [search, setSearch] = useState(initialSearch || "");
  const [status, setStatus] = useState(initialStatus || "ALL");

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(newParams)) {
      if (value === null || value === "" || value === "ALL") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    router.push(`/reports?${params.toString()}`);
  };

  const handleDateRangeChange = (val: string) => {
    setDateRange(val);
    updateFilters({ dateRange: val, page: "1" });
  };

  const handleStatusChange = (val: string) => {
    setStatus(val);
    updateFilters({ status: val, page: "1" });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search, page: "1" });
  };

  const handlePageChange = (newPage: number) => {
    updateFilters({ page: String(newPage) });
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
    <div className="flex flex-col gap-8 w-full">
      {/* Date Range Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Performance Overview
          </h2>
          <p className="text-sm text-muted-foreground">
            Aggregate email delivery and engagement metrics across your account
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <select
            value={dateRange}
            onChange={(e) => handleDateRangeChange(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-medium"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="12m">Last 12 months</option>
            <option value="all">All time</option>
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          title="Campaigns Sent"
          value={overviewData.metrics.totalCampaignsSent.toLocaleString()}
          icon={Send}
          colorClass="text-primary bg-primary/10"
        />
        <MetricCard
          title="Total Recipients"
          value={overviewData.metrics.totalRecipients.toLocaleString()}
          icon={Users}
          colorClass="text-indigo-500 bg-indigo-500/10"
        />
        <MetricCard
          title="Delivery Rate"
          value={`${overviewData.metrics.deliveryRate}%`}
          subtitle={`${overviewData.metrics.deliveredCount.toLocaleString()} delivered`}
          icon={CheckCircle2}
          colorClass="text-emerald-500 bg-emerald-500/10"
          badge={{
            text:
              overviewData.metrics.deliveryRate >= 95 ? "Excellent" : "Normal",
            variant:
              overviewData.metrics.deliveryRate >= 95 ? "success" : "default",
          }}
        />
        <MetricCard
          title="Open Rate"
          value={`${overviewData.metrics.openRate}%`}
          subtitle={`${overviewData.metrics.openedCount.toLocaleString()} opened`}
          icon={Eye}
          colorClass="text-sky-500 bg-sky-500/10"
          badge={{
            text: `${overviewData.metrics.openRate}%`,
            variant: "info",
          }}
        />
        <MetricCard
          title="Click Rate"
          value={`${overviewData.metrics.clickRate}%`}
          subtitle={`${overviewData.metrics.clickedCount.toLocaleString()} clicked`}
          icon={MousePointer}
          colorClass="text-violet-500 bg-violet-500/10"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${overviewData.metrics.bounceRate}%`}
          subtitle={`${overviewData.metrics.bouncedCount.toLocaleString()} bounced`}
          icon={AlertTriangle}
          colorClass="text-rose-500 bg-rose-500/10"
          badge={{
            text: overviewData.metrics.bounceRate < 2 ? "Healthy" : "High",
            variant:
              overviewData.metrics.bounceRate < 2 ? "success" : "destructive",
          }}
        />
      </div>

      {/* Timeseries Chart */}
      <DeliveryChart data={overviewData.timeseries} />

      {/* Campaigns Report Section */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Campaign Reports
            </h3>
            <p className="text-sm text-muted-foreground">
              Detailed delivery and engagement breakdown for individual
              broadcast campaigns
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full max-w-xs sm:w-64"
            >
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search campaigns..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-sm"
              />
            </form>

            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="SENDING">Sending</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>

        {/* Campaigns Report Table */}
        <div className="rounded-lg border border-border/60 bg-card/50 overflow-hidden shadow-sm backdrop-blur-sm">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[30%]">Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Recipients</TableHead>
                <TableHead className="text-right">Delivery Rate</TableHead>
                <TableHead className="text-right">Open Rate</TableHead>
                <TableHead className="text-right">Click Rate</TableHead>
                <TableHead className="text-right">Sent Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaignsData.items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-32 text-center text-base text-muted-foreground"
                  >
                    No campaigns found matching the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                campaignsData.items.map((c) => (
                  <TableRow
                    key={c.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <Link
                        href={`/reports/campaigns/${c.id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors block truncate max-w-xs"
                      >
                        {c.name}
                      </Link>
                      {c.subject && (
                        <span className="text-sm text-muted-foreground truncate block max-w-xs">
                          {c.subject}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(c.status)}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {c.totalRecipients.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {c.deliveryRate}%
                    </TableCell>
                    <TableCell className="text-right font-medium text-indigo-600 dark:text-indigo-400">
                      {c.openRate}%
                    </TableCell>
                    <TableCell className="text-right font-medium text-sky-600 dark:text-sky-400">
                      {c.clickRate}%
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {c.sentAt ? new Date(c.sentAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        className="h-8 gap-1 text-sm"
                      >
                        <Link href={`/reports/campaigns/${c.id}`}>
                          <span>View</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>
            Showing {campaignsData.items.length} of {campaignsData.total}{" "}
            campaigns (Page {campaignsData.page} of {campaignsData.totalPages})
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={campaignsData.page <= 1}
              onClick={() => handlePageChange(campaignsData.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={campaignsData.page >= campaignsData.totalPages}
              onClick={() => handlePageChange(campaignsData.page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
