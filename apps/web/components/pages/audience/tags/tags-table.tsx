"use client";

import React, { useState, useEffect } from "react";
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
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  MoreHorizontal,
  Plus,
  Search,
  Tag as TagIcon,
  FileEdit,
  Trash2,
  Eye,
  Archive,
  ArchiveRestore,
  Users,
} from "lucide-react";
import { deleteTag, updateTag } from "../../../../lib/actions/tags";
import { EmptyState } from "../../../ui/EmptyState";
import { TagDialog } from "./tag-dialog";
import type { TagT } from "../../../../types/tags";

interface TagsTableProps {
  tags: TagT[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function TagsTable({ tags, meta }: TagsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get("status") || "ALL",
  );

  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagT | null>(null);

  // Alert Dialog State (Delete confirmation)
  const [deletingTag, setDeletingTag] = useState<TagT | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounced search sync with URL
  useEffect(() => {
    const handler = setTimeout(() => {
      const currentSearch = searchParams.get("search") || "";
      if (search !== currentSearch) {
        const params = new URLSearchParams(searchParams.toString());
        if (search) {
          params.set("search", search);
          params.set("page", "1");
        } else {
          params.delete("search");
        }
        router.push(`${pathname}?${params.toString()}`);
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [search, router, pathname, searchParams]);

  const handleStatusChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    const params = new URLSearchParams(searchParams.toString());
    if (newStatus !== "ALL") {
      params.set("status", newStatus);
    } else {
      params.delete("status");
    }
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleCreateNew = () => {
    setEditingTag(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (tag: TagT) => {
    setEditingTag(tag);
    setIsDialogOpen(true);
  };

  const handleToggleArchive = async (tag: TagT) => {
    const nextStatus = tag.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    try {
      const res = await updateTag(tag.id, { status: nextStatus });
      if (!res.success) {
        toast.error(res.error || "Failed to update tag status");
      } else {
        toast.success(
          `Tag ${nextStatus === "ARCHIVED" ? "archived" : "activated"} successfully`,
        );
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update tag status",
      );
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTag) return;

    try {
      setIsDeleting(true);
      const res = await deleteTag(deletingTag.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete tag");
      } else {
        toast.success(`Tag "${deletingTag.name}" deleted successfully`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete tag");
    } finally {
      setIsDeleting(false);
      setDeletingTag(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Filter & Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tags by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <Button onClick={handleCreateNew} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Tag
        </Button>
      </div>

      {/* Table Container */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[35%]">Name</TableHead>
              <TableHead className="w-[15%]">Color</TableHead>
              <TableHead className="w-[15%]">Contacts</TableHead>
              <TableHead className="w-[15%]">Status</TableHead>
              <TableHead className="w-[10%]">Created</TableHead>
              <TableHead className="w-[10%] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tags.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center">
                  <EmptyState
                    title={search ? "No tags found" : "No tags yet"}
                    description={
                      search
                        ? "No tags match your search criteria. Try a different query."
                        : "Create tags to organize and label contacts across your audience."
                    }
                    icon={TagIcon}
                  />
                </TableCell>
              </TableRow>
            ) : (
              tags.map((tag) => (
                <TableRow key={tag.id}>
                  {/* Name with Color dot */}
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: tag.color || "#3B82F6" }}
                      />
                      <Link
                        href={`/audience/tags/${tag.id}`}
                        className="hover:underline text-foreground font-semibold"
                      >
                        {tag.name}
                      </Link>
                    </div>
                  </TableCell>

                  {/* Color hex badge */}
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm px-2 py-0.5 rounded-md border bg-muted/40">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: tag.color || "#3B82F6" }}
                      />
                      {tag.color}
                    </span>
                  </TableCell>

                  {/* Total Contacts */}
                  <TableCell className="text-muted-foreground text-base">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground/70" />
                      <span>{tag._count?.contacts ?? 0}</span>
                    </div>
                  </TableCell>

                  {/* Status Badge */}
                  <TableCell>
                    <Badge
                      variant={
                        tag.status === "ACTIVE" ? "default" : "secondary"
                      }
                    >
                      {tag.status}
                    </Badge>
                  </TableCell>

                  {/* Created At */}
                  <TableCell className="text-muted-foreground text-base whitespace-nowrap">
                    {new Date(tag.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>

                  {/* Action Menu */}
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          disabled={isDeleting && deletingTag?.id === tag.id}
                        >
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/audience/tags/${tag.id}`}
                            className="cursor-pointer flex items-center"
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleEdit(tag)}
                          className="cursor-pointer"
                        >
                          <FileEdit className="mr-2 h-4 w-4" />
                          Edit Tag
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleToggleArchive(tag)}
                          className="cursor-pointer"
                        >
                          {tag.status === "ACTIVE" ? (
                            <>
                              <Archive className="mr-2 h-4 w-4" />
                              Archive Tag
                            </>
                          ) : (
                            <>
                              <ArchiveRestore className="mr-2 h-4 w-4" />
                              Activate Tag
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeletingTag(tag)}
                          className="cursor-pointer text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Tag
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-base text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{" "}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} tags
          </p>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(meta.page - 1)}
              disabled={meta.page <= 1}
            >
              Previous
            </Button>
            <span className="text-base font-medium">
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

      {/* Tag Modal Form Dialog */}
      <TagDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={() => router.refresh()}
        tag={editingTag}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deletingTag}
        onOpenChange={(open) => !open && setDeletingTag(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deletingTag?.name}&quot;?
              Contacts will not be deleted, but this tag will be removed from
              all associated contacts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Tag"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
