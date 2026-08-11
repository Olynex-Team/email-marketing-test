"use client";

import React, { useState } from "react";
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
  Search,
  ChevronLeft,
  ChevronRight,
  History,
  AlertCircle,
} from "lucide-react";
import { RecipientTimelineModal } from "./recipient-timeline-modal";
import type {
  RecipientActivityResponse,
  RecipientActivityItem,
  RecipientActivityQuery,
} from "@repo/validation";

interface RecipientActivityTableProps {
  campaignId: string;
  initialData: RecipientActivityResponse;
  onFetchPage: (params: RecipientActivityQuery) => Promise<void>;
  loading?: boolean;
}

export function RecipientActivityTable({
  campaignId,
  initialData,
  onFetchPage,
  loading = false,
}: RecipientActivityTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "SENT" | "FAILED" | "QUEUED" | "PENDING"
  >("ALL");
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFetchPage({
      page: 1,
      search: search || undefined,
      deliveryStatus: statusFilter === "ALL" ? undefined : statusFilter,
    });
  };

  const handleStatusChange = (val: string) => {
    const parsedVal = val as "ALL" | "SENT" | "FAILED" | "QUEUED" | "PENDING";
    setStatusFilter(parsedVal);
    onFetchPage({
      page: 1,
      search: search || undefined,
      deliveryStatus: parsedVal === "ALL" ? undefined : parsedVal,
    });
  };

  const handlePageChange = (newPage: number) => {
    onFetchPage({
      page: newPage,
      search: search || undefined,
      deliveryStatus: statusFilter === "ALL" ? undefined : statusFilter,
    });
  };

  const openTimeline = (recipientId: string) => {
    setSelectedRecipientId(recipientId);
    setModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SENT":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            Delivered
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
      case "QUEUED":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
          >
            Queued
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400"
          >
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex-1 max-w-sm"
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by recipient email or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-base"
          />
        </form>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="SENT">Delivered</option>
            <option value="FAILED">Failed</option>
            <option value="QUEUED">Queued</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {/* Recipient Table */}
      <div className="rounded-md border border-border/60 bg-card/40 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[300px]">Recipient</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Dispatched At</TableHead>
              <TableHead>Tracking Events</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-base text-muted-foreground"
                >
                  Loading recipients...
                </TableCell>
              </TableRow>
            ) : initialData.items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-base text-muted-foreground"
                >
                  No recipients found matching your filter criteria.
                </TableCell>
              </TableRow>
            ) : (
              initialData.items.map((item: RecipientActivityItem) => (
                <TableRow
                  key={item.id}
                  className="hover:bg-muted/40 transition-colors cursor-pointer"
                  onClick={() => openTimeline(item.id)}
                >
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {item.email}
                    </div>
                    {item.name && (
                      <div className="text-sm text-muted-foreground">
                        {item.name}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(item.deliveryStatus)}
                      {item.failureReason && (
                        <span
                          title={item.failureReason}
                          className="cursor-help text-rose-500"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.sentAt
                      ? new Date(item.sentAt).toLocaleString()
                      : item.queuedAt
                        ? `Queued: ${new Date(item.queuedAt).toLocaleTimeString()}`
                        : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-sm font-mono">
                      {item.eventsCount} events
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1 text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTimeline(item.id);
                      }}
                    >
                      <History className="h-3.5 w-3.5" />
                      Timeline
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing {initialData.items.length} of {initialData.total} recipients
          (Page {initialData.page} of {initialData.totalPages})
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0"
            disabled={initialData.page <= 1 || loading}
            onClick={() => handlePageChange(initialData.page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0"
            disabled={initialData.page >= initialData.totalPages || loading}
            onClick={() => handlePageChange(initialData.page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Timeline Modal */}
      <RecipientTimelineModal
        campaignId={campaignId}
        recipientId={selectedRecipientId}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
