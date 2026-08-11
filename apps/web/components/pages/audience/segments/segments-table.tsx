"use client";

import React, { useState, useTransition, useEffect, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
  Users,
  Layers,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { EmptyState } from "../../../ui/EmptyState";
import { SegmentDialog } from "./segment-dialog";
import { deleteSegment, updateSegment } from "../../../../lib/actions/segments";
import type { SegmentT } from "../../../../types/segments";

interface SegmentsTableProps {
  segments: SegmentT[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function SegmentsTable({ segments, meta }: SegmentsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const currentSearch = searchParams.get("search") || "";
  const currentStatus = searchParams.get("status") || "ALL";

  const [searchValue, setSearchValue] = useState(currentSearch);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<SegmentT | null>(null);

  // Delete Dialog state
  const [deleteTarget, setDeleteTarget] = useState<SegmentT | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Update URL params
  const updateQuery = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "ALL") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== "page") {
        params.delete("page");
      }
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [pathname, router, searchParams],
  );

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== currentSearch) {
        updateQuery("search", searchValue);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchValue, currentSearch, updateQuery]);

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      const res = await deleteSegment(deleteTarget.id);
      if (res.success) {
        toast.success(`Segment "${deleteTarget.name}" deleted successfully`);
        setDeleteTarget(null);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete segment");
      }
    } catch {
      toast.error("An unexpected error occurred while deleting");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (segment: SegmentT) => {
    const newStatus = segment.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    try {
      const res = await updateSegment(segment.id, { status: newStatus });
      if (res.success) {
        toast.success(
          `Segment ${newStatus === "ARCHIVED" ? "archived" : "reactivated"} successfully`,
        );
        router.refresh();
      } else {
        toast.error(res.error || "Failed to update segment status");
      }
    } catch {
      toast.error("An unexpected error occurred");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-3">
          {/* Search input */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search segments..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-9 h-9 text-base"
            />
          </div>

          {/* Status Filter */}
          <div className="w-36 shrink-0">
            <select
              value={currentStatus}
              onChange={(e) => updateQuery("status", e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>

        {/* Create Button */}
        <Button
          onClick={() => setCreateDialogOpen(true)}
          className="gap-2 shrink-0 h-9 font-medium shadow-xs"
        >
          <Plus className="h-4 w-4" />
          Create SegmentT
        </Button>
      </div>

      {/* Segments Table */}
      <div className="rounded-md border bg-card overflow-hidden">
        {segments.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={
                searchValue || currentStatus !== "ALL"
                  ? "No matching segments found"
                  : "No segments created yet"
              }
              description={
                searchValue || currentStatus !== "ALL"
                  ? "Try adjusting your search criteria or status filter."
                  : "Segments let you automatically group contacts based on dynamic rules and tags."
              }
              icon={Layers}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">SegmentT Name</TableHead>
                <TableHead>Rules Condition</TableHead>
                <TableHead>Total Contacts</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-[70px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {segments.map((segment) => {
                const conditionCount = segment.rules?.conditions?.length || 0;
                const matchType = segment.rules?.matchType || "AND";

                return (
                  <TableRow key={segment.id} className="hover:bg-muted/40">
                    <TableCell className="font-medium">
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={`/audience/segments/${segment.id}`}
                          className="hover:underline font-semibold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5"
                        >
                          <Layers className="h-4 w-4 text-primary shrink-0" />
                          <span>{segment.name}</span>
                        </Link>
                        {segment.description && (
                          <span className="text-sm text-muted-foreground line-clamp-1 max-w-sm">
                            {segment.description}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-sm font-normal gap-1"
                      >
                        <Filter className="h-3 w-3 text-muted-foreground" />
                        <span>
                          {conditionCount}{" "}
                          {conditionCount === 1 ? "rule" : "rules"} ({matchType}
                          )
                        </span>
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5 text-base">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-medium">
                          {segment.totalContacts?.toLocaleString() ?? 0}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          matching
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          segment.status === "ACTIVE" ? "default" : "secondary"
                        }
                        className="text-[11px]"
                      >
                        {segment.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-base text-muted-foreground">
                      {new Date(segment.createdAt).toLocaleDateString(
                        undefined,
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        },
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuLabel className="text-sm">
                            Actions
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            asChild
                            className="text-sm cursor-pointer"
                          >
                            <Link href={`/audience/segments/${segment.id}`}>
                              <Eye className="h-3.5 w-3.5 mr-2" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setEditingSegment(segment)}
                            className="text-sm cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5 mr-2" />
                            Edit Rules
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleToggleStatus(segment)}
                            className="text-sm cursor-pointer"
                          >
                            {segment.status === "ACTIVE" ? (
                              <>
                                <Archive className="h-3.5 w-3.5 mr-2 text-amber-500" />
                                <span>Archive SegmentT</span>
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                                <span>Reactivate SegmentT</span>
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(segment)}
                            className="text-sm text-destructive focus:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-2" />
                            Delete SegmentT
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination Bar */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 pt-2">
          <p className="text-sm text-muted-foreground">
            Showing Page {meta.page} of {meta.totalPages} ({meta.total} total
            segments)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm gap-1"
              disabled={meta.page <= 1}
              onClick={() => handlePageChange(meta.page - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm gap-1"
              disabled={meta.page >= meta.totalPages}
              onClick={() => handlePageChange(meta.page + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <SegmentDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />

      {/* Edit Dialog */}
      {editingSegment && (
        <SegmentDialog
          open={!!editingSegment}
          onOpenChange={(open) => {
            if (!open) setEditingSegment(null);
          }}
          segment={editingSegment}
        />
      )}

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SegmentT</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the segment &ldquo;
              {deleteTarget?.name}&rdquo;? Contacts in your audience will not be
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete SegmentT"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
