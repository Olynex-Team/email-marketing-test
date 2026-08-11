"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  RotateCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  ChevronLeft,
  ChevronRight,
  RefreshCcw,
  Loader2,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  getCampaignRecipients,
  retryCampaign,
} from "../../../../../lib/actions/campaigns";
import { DELIVERY_STATUS_COLORS, DELIVERY_STATUS_LABELS } from "../../utils";
import type {
  CampaignRecipientItem,
  DeliveryStatus,
  CampaignRecipientsResponse,
} from "../../types";

interface CampaignRecipientsListProps {
  campaignId: string;
  initialData?: CampaignRecipientsResponse;
}

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Sent", value: "SENT" },
  { label: "Failed", value: "FAILED" },
  { label: "Queued", value: "QUEUED" },
  { label: "Sending", value: "SENDING" },
  { label: "Pending", value: "PENDING" },
];

export function CampaignRecipientsList({
  campaignId,
  initialData,
}: CampaignRecipientsListProps) {
  const [data, setData] = useState<CampaignRecipientItem[]>(
    initialData?.data || [],
  );
  const [meta, setMeta] = useState(
    initialData?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 },
  );
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Retry state
  const [isBulkRetryOpen, setIsBulkRetryOpen] = useState<boolean>(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const fetchRecipients = useCallback(
    async (
      targetPage = page,
      targetStatus = statusFilter,
      targetSearch = search,
    ) => {
      setIsLoading(true);
      try {
        const res = await getCampaignRecipients(campaignId, {
          page: targetPage,
          limit: 20,
          status:
            targetStatus === "ALL"
              ? undefined
              : (targetStatus as DeliveryStatus),
          search: targetSearch || undefined,
        });

        if (res.success && res.data) {
          setData(res.data.data);
          setMeta(res.data.meta);
        } else {
          toast.error(res.error || "Failed to fetch recipients.");
        }
      } catch {
        toast.error("An unexpected error occurred loading recipients.");
      } finally {
        setIsLoading(false);
      }
    },
    [campaignId, page, statusFilter, search],
  );

  useEffect(() => {
    void fetchRecipients(page, statusFilter, search);
  }, [page, statusFilter, search, fetchRecipients]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleRetrySingle = async (recipientId: string) => {
    setRetryingId(recipientId);
    try {
      const res = await retryCampaign(campaignId, {
        recipientIds: [recipientId],
      });
      if (!res.success) {
        toast.error(res.error || "Failed to retry recipient.");
        return;
      }
      toast.success("Retry enqueued successfully.");
      void fetchRecipients();
    } catch {
      toast.error("An unexpected error occurred during retry.");
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    setIsLoading(true);
    try {
      const res = await retryCampaign(campaignId);
      if (!res.success) {
        toast.error(res.error || "Failed to retry failed recipients.");
        return;
      }
      toast.success(res.data?.message || "Retries enqueued successfully.");
      setIsBulkRetryOpen(false);
      void fetchRecipients();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="shadow-xs border bg-card">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base font-semibold">
              Recipient Delivery History
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              ({meta.total.toLocaleString()} total)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search email or name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-8 h-8 text-sm w-48 sm:w-60"
              />
            </form>

            {/* Filter by Status */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 text-sm">
                  <Filter className="h-3 w-3 mr-1.5 text-muted-foreground" />
                  {STATUS_FILTERS.find((f) => f.value === statusFilter)?.label}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 text-sm">
                {STATUS_FILTERS.map((filter) => (
                  <DropdownMenuItem
                    key={filter.value}
                    onClick={() => handleStatusChange(filter.value)}
                    className="cursor-pointer"
                  >
                    {filter.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Retry All Failed Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBulkRetryOpen(true)}
              className="h-8 text-sm text-destructive hover:bg-destructive/10"
            >
              <RefreshCcw className="h-3 w-3 mr-1.5" />
              Retry Failed
            </Button>

            {/* Refresh Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fetchRecipients()}
              disabled={isLoading}
              className="h-8 w-8 text-muted-foreground"
            >
              <RotateCw
                className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="rounded-md border-t overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="text-sm bg-muted/40">
                <TableHead className="font-semibold text-foreground">
                  Recipient
                </TableHead>
                <TableHead className="font-semibold text-foreground">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-foreground">
                  Retries
                </TableHead>
                <TableHead className="font-semibold text-foreground">
                  Timestamps
                </TableHead>
                <TableHead className="font-semibold text-foreground">
                  Failure Reason
                </TableHead>
                <TableHead className="text-right font-semibold text-foreground">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                    Loading recipients...
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No recipients matching the filter criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((recipient) => {
                  const isEligibleForRetry =
                    recipient.deliveryStatus === "FAILED" &&
                    recipient.retryCount < 3;

                  return (
                    <TableRow key={recipient.id} className="text-sm">
                      {/* Recipient info */}
                      <TableCell className="py-2.5">
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">
                            {recipient.email}
                          </span>
                          {recipient.name && (
                            <span className="text-[11px] text-muted-foreground">
                              {recipient.name}{" "}
                              {recipient.company
                                ? `• ${recipient.company}`
                                : ""}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Delivery Status */}
                      <TableCell className="py-2.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            DELIVERY_STATUS_COLORS[recipient.deliveryStatus] ||
                            ""
                          }`}
                        >
                          {DELIVERY_STATUS_LABELS[recipient.deliveryStatus] ||
                            recipient.deliveryStatus}
                        </span>
                      </TableCell>

                      {/* Retry Count */}
                      <TableCell className="py-2.5">
                        <span className="text-muted-foreground font-mono text-[11px]">
                          {recipient.retryCount} / 3
                        </span>
                      </TableCell>

                      {/* Timestamps */}
                      <TableCell className="py-2.5 text-[11px] text-muted-foreground">
                        {recipient.sentAt ? (
                          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" />
                            Sent:{" "}
                            {new Date(recipient.sentAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </div>
                        ) : recipient.failedAt ? (
                          <div className="flex items-center gap-1 text-destructive">
                            <AlertCircle className="h-3 w-3" />
                            Failed:{" "}
                            {new Date(recipient.failedAt).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              },
                            )}
                          </div>
                        ) : recipient.queuedAt ? (
                          <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <Clock className="h-3 w-3" />
                            Queued:{" "}
                            {new Date(recipient.queuedAt).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              },
                            )}
                          </div>
                        ) : (
                          <span className="italic text-muted-foreground/60">
                            Pending
                          </span>
                        )}
                      </TableCell>

                      {/* Failure Reason */}
                      <TableCell className="py-2.5 max-w-[220px]">
                        {recipient.failureReason ? (
                          <span
                            className="text-destructive font-mono text-[11px] truncate block"
                            title={recipient.failureReason}
                          >
                            {recipient.failureReason}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </TableCell>

                      {/* Action */}
                      <TableCell className="py-2.5 text-right">
                        {isEligibleForRetry ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRetrySingle(recipient.id)}
                            disabled={retryingId === recipient.id}
                            className="h-7 px-2 text-[11px]"
                          >
                            {retryingId === recipient.id ? (
                              <Loader2 className="h-3 w-3 animate-spin mr-1" />
                            ) : (
                              <RotateCw className="h-3 w-3 mr-1" />
                            )}
                            Retry
                          </Button>
                        ) : recipient.deliveryStatus === "FAILED" &&
                          recipient.retryCount >= 3 ? (
                          <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-semibold">
                            Max Retries
                          </span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination controls */}
        <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-muted-foreground">
          <div>
            Showing Page {meta.page} of {meta.totalPages || 1}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="h-7 px-2"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page >= meta.totalPages || isLoading}
              className="h-7 px-2"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Bulk Retry Confirmation Dialog */}
      <AlertDialog open={isBulkRetryOpen} onOpenChange={setIsBulkRetryOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry Failed Recipients</AlertDialogTitle>
            <AlertDialogDescription>
              This will re-enqueue all failed recipients who have not yet
              reached the maximum retry limit (3 attempts).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRetryAllFailed}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Enqueuing Retries...
                </>
              ) : (
                "Confirm Retry"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
