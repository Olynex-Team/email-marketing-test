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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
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
  BarChart3,
} from "lucide-react";
import { MetricCard } from "./metric-card";
import { DeliveryChart } from "./delivery-chart";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { EmptyState } from "../../../../components/ui/EmptyState";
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

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Performance Overview
          </h2>
          <p className="text-xs text-muted-foreground">
            Aggregate email delivery and engagement metrics across your account
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={dateRange} onValueChange={handleDateRangeChange}>
            <SelectTrigger className="w-[155px]">
              <SelectValue placeholder="Timeframe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards Grid (3-column balanced rhythm on desktop) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title="Campaigns Sent"
          value={overviewData.metrics.totalCampaignsSent.toLocaleString()}
          icon={Send}
          colorClass="text-primary bg-primary/10 border-primary/15"
        />
        <MetricCard
          title="Total Recipients"
          value={overviewData.metrics.totalRecipients.toLocaleString()}
          icon={Users}
          colorClass="text-primary bg-primary/10 border-primary/15"
        />
        <MetricCard
          title="Delivery Rate"
          value={`${overviewData.metrics.deliveryRate}%`}
          subtitle={`${overviewData.metrics.deliveredCount.toLocaleString()} delivered`}
          icon={CheckCircle2}
          colorClass="text-success-text bg-success-subtle border-success/20"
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
          colorClass="text-info-text bg-info-subtle border-info/20"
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
          colorClass="text-info-text bg-info-subtle border-info/20"
        />
        <MetricCard
          title="Bounce Rate"
          value={`${overviewData.metrics.bounceRate}%`}
          subtitle={`${overviewData.metrics.bouncedCount.toLocaleString()} bounced`}
          icon={AlertTriangle}
          colorClass="text-destructive-text bg-destructive-subtle border-destructive/20"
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
            <p className="text-xs text-muted-foreground">
              Detailed delivery and engagement breakdown for broadcast campaigns
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full max-w-xs sm:w-64"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search campaigns..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8"
              />
            </form>

            <Select value={status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="SENDING">Sending</SelectItem>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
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
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8} className="p-0">
                    <EmptyState
                      compact
                      icon={BarChart3}
                      title="No campaigns match your filters"
                      description="Try clearing your search term or switching the status/timeframe filters."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                campaignsData.items.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link
                        href={`/reports/campaigns/${c.id}`}
                        className="block max-w-xs truncate font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {c.name}
                      </Link>
                      {c.subject && (
                        <span className="block max-w-xs truncate text-xs text-muted-foreground">
                          {c.subject}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="text-right font-semibold text-foreground tabular-nums">
                      {c.totalRecipients.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-medium text-success-text tabular-nums">
                      {c.deliveryRate}%
                    </TableCell>
                    <TableCell className="text-right font-medium text-primary tabular-nums">
                      {c.openRate}%
                    </TableCell>
                    <TableCell className="text-right font-medium text-info-text tabular-nums">
                      {c.clickRate}%
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                      {c.sentAt
                        ? new Date(c.sentAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="xs" asChild className="gap-1">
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

        <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <div>
            Showing {campaignsData.items.length} of {campaignsData.total}{" "}
            campaigns (Page {campaignsData.page} of {campaignsData.totalPages})
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={campaignsData.page <= 1}
              onClick={() => handlePageChange(campaignsData.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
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
