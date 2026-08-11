"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  Edit2,
  Trash2,
  Copy,
  UploadCloud,
  Archive,
  ExternalLink,
  BarChart3,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@repo/ui/components/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import { CreateLandingPageDialog } from "./create-landing-page-dialog";
import {
  duplicateLandingPage,
  publishLandingPage,
  archiveLandingPage,
  deleteLandingPage,
} from "../../../../lib/actions/landing-pages";
import type {
  LandingPage,
  LandingPagesResponse,
  LandingPageStatus,
} from "../types";
import { format } from "date-fns";

interface LandingPagesTableProps {
  initialData: LandingPagesResponse;
  initialSearch?: string;
  initialStatus?: string;
}

const STATUS_TABS: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Archived", value: "ARCHIVED" },
];

export function LandingPagesTable({
  initialData,
  initialSearch = "",
  initialStatus = "",
}: LandingPagesTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(initialSearch);
  const [deleteTarget, setDeleteTarget] = useState<LandingPage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const landingPages = initialData.data || [];
  const meta = initialData.meta || {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  const updateFilters = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`/landing-pages?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: search.trim() || undefined, page: "1" });
  };

  const handleStatusChange = (status: string) => {
    updateFilters({ status: status || undefined, page: "1" });
  };

  const handlePageChange = (newPage: number) => {
    updateFilters({ page: newPage.toString() });
  };

  const handleDuplicate = async (lp: LandingPage) => {
    setActionLoadingId(lp.id);
    try {
      const res = await duplicateLandingPage(lp.id);
      if (res.success) {
        toast.success(`Duplicated "${lp.name}" as draft.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to duplicate landing page.");
      }
    } catch {
      toast.error("An error occurred while duplicating.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handlePublish = async (lp: LandingPage) => {
    setActionLoadingId(lp.id);
    try {
      const res = await publishLandingPage(lp.id);
      if (res.success) {
        toast.success(`Landing page "${lp.name}" published!`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to publish landing page.");
      }
    } catch {
      toast.error("An error occurred while publishing.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleArchive = async (lp: LandingPage) => {
    setActionLoadingId(lp.id);
    try {
      const res = await archiveLandingPage(lp.id);
      if (res.success) {
        toast.success(`Landing page "${lp.name}" archived.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to archive landing page.");
      }
    } catch {
      toast.error("An error occurred while archiving.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteLandingPage(deleteTarget.id);
      if (res.success) {
        toast.success(`Landing page "${deleteTarget.name}" deleted.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete landing page.");
      }
    } catch {
      toast.error("An error occurred while deleting.");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const getStatusBadge = (status: LandingPageStatus) => {
    switch (status) {
      case "PUBLISHED":
        return (
          <Badge
            variant="default"
            className="bg-emerald-500 hover:bg-emerald-600"
          >
            Published
          </Badge>
        );
      case "DRAFT":
        return <Badge variant="secondary">Draft</Badge>;
      case "ARCHIVED":
        return (
          <Badge variant="outline" className="text-muted-foreground">
            Archived
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-muted p-1 rounded-lg self-start">
          {STATUS_TABS.map((tab) => {
            const isActive = initialStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleStatusChange(tab.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  isActive
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-2">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 sm:w-64"
          >
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search landing pages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm"
            />
          </form>
          <CreateLandingPageDialog />
        </div>
      </div>

      {/* Landing Pages Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Landing Page</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Views</TableHead>
              <TableHead className="text-center">Submissions</TableHead>
              <TableHead className="text-center">Conv. Rate</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {landingPages.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-muted-foreground"
                >
                  No landing pages found.
                </TableCell>
              </TableRow>
            ) : (
              landingPages.map((lp) => (
                <TableRow key={lp.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <Link
                        href={`/landing-pages/${lp.id}/builder`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {lp.name}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        /{lp.slug}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(lp.status)}</TableCell>
                  <TableCell className="text-center font-medium">
                    {lp.metrics?.views ?? 0}
                  </TableCell>
                  <TableCell className="text-center font-medium">
                    {lp.metrics?.submissions ?? 0}
                  </TableCell>
                  <TableCell className="text-center font-medium text-emerald-600 dark:text-emerald-400">
                    {lp.metrics?.conversionRate
                      ? `${lp.metrics.conversionRate}%`
                      : "0.00%"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(lp.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        title="Edit Builder"
                      >
                        <Link href={`/landing-pages/${lp.id}/builder`}>
                          <Edit2 className="h-4 w-4" />
                        </Link>
                      </Button>
                      {lp.status === "PUBLISHED" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          title="View Live"
                        >
                          <a
                            href={`/public/pages/${lp.slug}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={actionLoadingId === lp.id}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/landing-pages/${lp.id}/builder`}>
                              <Edit2 className="mr-2 h-4 w-4" />
                              Edit in Builder
                            </Link>
                          </DropdownMenuItem>
                          {lp.status === "PUBLISHED" && (
                            <DropdownMenuItem asChild>
                              <a
                                href={`/public/pages/${lp.slug}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                View Live Page
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => handleDuplicate(lp)}>
                            <Copy className="mr-2 h-4 w-4" />
                            Duplicate Page
                          </DropdownMenuItem>
                          {lp.status === "DRAFT" && (
                            <DropdownMenuItem onClick={() => handlePublish(lp)}>
                              <UploadCloud className="mr-2 h-4 w-4" />
                              Publish Page
                            </DropdownMenuItem>
                          )}
                          {lp.status === "PUBLISHED" && (
                            <DropdownMenuItem onClick={() => handleArchive(lp)}>
                              <Archive className="mr-2 h-4 w-4" />
                              Archive Page
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(lp)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Page
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 py-2">
          <div className="text-xs text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{" "}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{" "}
            results
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(meta.page - 1)}
              disabled={meta.page <= 1}
            >
              Previous
            </Button>
            <span className="text-xs font-medium">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(meta.page + 1)}
              disabled={meta.page >= meta.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Are you sure you want to delete this landing page?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleteTarget?.name}&rdquo;.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
