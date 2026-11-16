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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  History,
  AlertCircle,
  Users,
} from "lucide-react";
import { RecipientTimelineModal } from "./recipient-timeline-modal";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { EmptyState } from "../../../../components/ui/EmptyState";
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="relative max-w-sm flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by recipient email or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9"
          />
        </form>

        <Select value={statusFilter} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[155px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="SENT">Delivered</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
            <SelectItem value="QUEUED">Queued</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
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
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  Loading recipients...
                </TableCell>
              </TableRow>
            ) : initialData.items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    compact
                    icon={Users}
                    title="No recipients match filters"
                    description="Adjust your search query or delivery status filter to inspect recipients."
                  />
                </TableCell>
              </TableRow>
            ) : (
              initialData.items.map((item: RecipientActivityItem) => (
                <TableRow
                  key={item.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`View delivery timeline for ${item.email}`}
                  className="cursor-pointer focus-visible:bg-muted/60 focus-visible:outline-none"
                  onClick={() => openTimeline(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openTimeline(item.id);
                    }
                  }}
                >
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {item.email}
                    </div>
                    {item.name && (
                      <div className="text-xs text-muted-foreground">
                        {item.name}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={
                          item.deliveryStatus === "SENT"
                            ? "DELIVERED"
                            : item.deliveryStatus
                        }
                      />
                      {item.failureReason && (
                        <span
                          title={item.failureReason}
                          className="cursor-help text-destructive"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {item.sentAt
                      ? new Date(item.sentAt).toLocaleString()
                      : item.queuedAt
                        ? `Queued: ${new Date(item.queuedAt).toLocaleTimeString()}`
                        : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral" className="font-mono tabular-nums">
                      {item.eventsCount} events
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="xs"
                      className="gap-1"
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

      <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
        <div>
          Showing {initialData.items.length} of {initialData.total} recipients
          (Page {initialData.page} of {initialData.totalPages})
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous page"
            disabled={initialData.page <= 1 || loading}
            onClick={() => handlePageChange(initialData.page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={initialData.page >= initialData.totalPages || loading}
            onClick={() => handlePageChange(initialData.page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <RecipientTimelineModal
        campaignId={campaignId}
        recipientId={selectedRecipientId}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
