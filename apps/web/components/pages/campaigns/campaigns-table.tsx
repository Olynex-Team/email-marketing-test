"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  MoreHorizontal,
  Copy,
  Trash2,
  Edit2,
  Archive,
  Megaphone,
  Loader2,
  RotateCcw,
  Calendar,
  Clock,
  ArrowRight,
  Users,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { toast } from "@repo/ui/hooks/use-toast";
import {
  deleteCampaign,
  duplicateCampaign,
  archiveCampaign,
} from "../../../lib/actions/campaigns";
import { CampaignDialog } from "./campaign-dialog";
import { StatusBadge } from "../../ui/StatusBadge";
import { CAMPAIGN_STATUS_LABELS } from "../../../app/(dashboard)/campaigns/utils";
import type {
  Campaign,
  CampaignsResponse,
} from "../../../app/(dashboard)/campaigns/types";

interface CampaignsTableProps {
  initialData: CampaignsResponse;
  initialSearch?: string;
  initialStatus?: string;
}

const STATUS_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "READY", label: "Ready" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "QUEUED", label: "Queued" },
  { value: "SENDING", label: "Sending" },
  { value: "SENT", label: "Sent" },
  { value: "COMPLETED", label: "Completed" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "ARCHIVED", label: "Archived" },
];

export function CampaignsTable({
  initialData,
  initialSearch = "",
  initialStatus = "",
}: CampaignsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);

  // Dialog & Action states
  const actionParam = searchParams.get("action");
  const [isCreateOpen, setIsCreateOpen] = useState(actionParam === "new");
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState<Campaign | null>(
    null,
  );
  const [isActionLoading, setIsActionLoading] = useState(false);

  useEffect(() => {
    if (actionParam === "new") {
      setIsCreateOpen(true);
    }
  }, [actionParam]);

  const { data: campaigns, meta } = initialData;

  const updateFilters = (newSearch: string, newStatus: string, newPage = 1) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newSearch) params.set("search", newSearch);
    else params.delete("search");

    if (newStatus) params.set("status", newStatus);
    else params.delete("status");

    if (newPage > 1) params.set("page", String(newPage));
    else params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters(search, status, 1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatus("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  const handleDuplicate = async (campaign: Campaign) => {
    setIsActionLoading(true);
    try {
      const res = await duplicateCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to duplicate campaign.");
        return;
      }
      toast.success(`Campaign "${campaign.name}" duplicated as draft.`);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleArchive = async (campaign: Campaign) => {
    setIsActionLoading(true);
    try {
      const res = await archiveCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to archive campaign.");
        return;
      }
      toast.success(`Campaign "${campaign.name}" archived.`);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCampaign) return;
    setIsActionLoading(true);

    try {
      const res = await deleteCampaign(deletingCampaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete campaign.");
        return;
      }
      toast.success(`Campaign "${deletingCampaign.name}" deleted.`);
      setDeletingCampaign(null);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const hasActiveFilters = search || status;

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Top Filter and Actions Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search and Filters */}
        <div className="flex flex-1 items-center gap-2.5 flex-wrap">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 min-w-[220px] max-w-sm"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </form>

          {/* Status Filter */}
          <Select
            value={status || "ALL"}
            onValueChange={(val) => {
              const next = val === "ALL" ? "" : val;
              setStatus(next);
              updateFilters(search, next, 1);
            }}
          >
            <SelectTrigger className="w-[165px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value || "ALL"}
                  value={opt.value || "ALL"}
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}

          {isPending && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {/* Primary Action: Create Campaign */}
        <Button
          size="sm"
          onClick={() => setIsCreateOpen(true)}
          className="h-9 font-medium shadow-xs"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create Campaign
        </Button>
      </div>

      {/* Main Table / Empty State Card */}
      <div className="rounded-xl border bg-card text-card-foreground shadow-xs overflow-hidden">
        {campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="p-3.5 rounded-full bg-primary/10 text-primary mb-3">
              <Megaphone className="h-8 w-8" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {hasActiveFilters ? "No matching campaigns" : "No campaigns yet"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-5">
              {hasActiveFilters
                ? "Try adjusting your search criteria or clear active filters to see all campaigns."
                : "Create your first email campaign to engage with your subscribers."}
            </p>
            {hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                <Plus className="h-4 w-4 mr-1.5" />
                Create Campaign
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead className="bg-muted/50 border-b text-sm font-medium text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    Campaign
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Audience
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Scheduled / Sent
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Created
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {campaigns.map((camp) => (
                  <tr
                    key={camp.id}
                    className="hover:bg-muted/30 transition-colors group"
                  >
                    {/* Name + Description */}
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col">
                        <Link
                          href={`/campaigns/${camp.id}`}
                          className="font-medium text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5"
                        >
                          <span>{camp.name}</span>
                          <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                        </Link>
                        {camp.description ? (
                          <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5 max-w-md">
                            {camp.description}
                          </p>
                        ) : (
                          <span className="text-xs text-muted-foreground/80 italic mt-0.5">
                            No description
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        status={camp.status}
                        label={CAMPAIGN_STATUS_LABELS[camp.status] || camp.status}
                      />
                    </td>

                    {/* Audience (Phase A representation) */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        <span>All Contacts</span>
                      </div>
                    </td>

                    {/* Scheduled / Sent Date */}
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                      {camp.sentAt ? (
                        <div className="flex items-center gap-1.5 text-success-text font-medium">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            Sent on{" "}
                            {new Date(camp.sentAt).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                              },
                            )}
                          </span>
                        </div>
                      ) : camp.scheduledAt ? (
                        <div className="flex items-center gap-1.5 text-info-text font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            {new Date(camp.scheduledAt).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>

                    {/* Created Date */}
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(camp.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>

                    {/* Row Actions */}
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-sm"
                        >
                          <Link href={`/campaigns/${camp.id}/wizard`}>
                            <Edit2 className="h-3.5 w-3.5 mr-1" />
                            Wizard
                          </Link>
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              disabled={isActionLoading}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/campaigns/${camp.id}`}
                                className="cursor-pointer"
                              >
                                <Megaphone className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                                View Details
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setEditingCampaign(camp)}
                              className="cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                              Edit Info
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDuplicate(camp)}
                              className="cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                              Duplicate
                            </DropdownMenuItem>
                            {camp.status !== "ARCHIVED" && (
                              <DropdownMenuItem
                                onClick={() => handleArchive(camp)}
                                className="cursor-pointer"
                              >
                                <Archive className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                                Archive
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingCampaign(camp)}
                              className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t bg-muted/20 text-sm text-muted-foreground">
            <span>
              Showing {campaigns.length} of {meta.total} campaigns (Page{" "}
              {meta.page} of {meta.totalPages})
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-sm"
                disabled={meta.page <= 1 || isPending}
                onClick={() => updateFilters(search, status, meta.page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-sm"
                disabled={meta.page >= meta.totalPages || isPending}
                onClick={() => updateFilters(search, status, meta.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Campaign Dialog */}
      <CampaignDialog
        open={isCreateOpen || !!editingCampaign}
        onOpenChange={(open) => {
          if (!open) {
            setIsCreateOpen(false);
            setEditingCampaign(null);
          }
        }}
        campaign={editingCampaign}
        onSuccess={() => {
          setIsCreateOpen(false);
          setEditingCampaign(null);
          router.refresh();
        }}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deletingCampaign}
        onOpenChange={(open) => {
          if (!open) setDeletingCampaign(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Campaign</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deletingCampaign?.name}
              &quot;? This will remove the campaign from your active list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isActionLoading}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isActionLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isActionLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete Campaign"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
