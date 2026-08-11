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
  Archive,
  LayoutTemplate,
  FileText,
  Sparkles,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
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
import { TemplateDialog } from "./template-dialog";
import {
  deleteTemplate,
  duplicateTemplate,
  updateTemplate,
} from "../../../../lib/actions/templates";
import type { TemplateSummary, TemplatesResponse } from "../types";
import { TEMPLATE_STATUS_COLORS } from "../utils";

interface TemplatesTableProps {
  initialData: TemplatesResponse;
  initialSearch?: string;
  initialStatus?: string;
  initialType?: string;
}

export function TemplatesTable({
  initialData,
  initialSearch = "",
  initialStatus = "",
  initialType = "",
}: TemplatesTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(initialSearch);
  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateSummary | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TemplateSummary | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<TemplateSummary | null>(
    null,
  );
  const [isArchiving, setIsArchiving] = useState(false);

  const templates = initialData.data || [];
  const meta = initialData.meta || {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  const updateFilters = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    router.push(`/templates?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: search.trim() || undefined, page: "1" });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteTemplate(deleteTarget.id);
      if (res.success) {
        toast.success(`Template "${deleteTarget.name}" deleted.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete template.");
      }
    } catch {
      toast.error("An error occurred while deleting the template.");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const res = await updateTemplate(archiveTarget.id, {
        status: "ARCHIVED",
      });
      if (res.success) {
        toast.success(`Template "${archiveTarget.name}" archived.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to archive template.");
      }
    } catch {
      toast.error("An error occurred while archiving the template.");
    } finally {
      setIsArchiving(false);
      setArchiveTarget(null);
    }
  };

  const handleDuplicate = async (template: TemplateSummary) => {
    setDuplicatingId(template.id);
    try {
      const res = await duplicateTemplate(template.id);
      if (res.success && res.data) {
        toast.success(`Created "${res.data.name}" as a copy.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to duplicate template.");
      }
    } catch {
      toast.error("An error occurred while duplicating the template.");
    } finally {
      setDuplicatingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-xl">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates by name or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 text-base"
            />
          </form>

          <select
            value={initialStatus}
            onChange={(e) =>
              updateFilters({ status: e.target.value || undefined, page: "1" })
            }
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">All Status</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={initialType}
            onChange={(e) =>
              updateFilters({ type: e.target.value || undefined, page: "1" })
            }
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">All Types</option>
            <option value="HTML">HTML</option>
            <option value="BUILDER">Builder</option>
          </select>
        </div>

        <Button
          onClick={() => {
            setSelectedTemplate(null);
            setDialogOpen(true);
          }}
          size="sm"
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Create Template</span>
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold text-sm">Name</TableHead>
              <TableHead className="font-semibold text-sm">Type</TableHead>
              <TableHead className="font-semibold text-sm">Status</TableHead>
              <TableHead className="font-semibold text-sm">Subject</TableHead>
              <TableHead className="font-semibold text-sm">Updated</TableHead>
              <TableHead className="font-semibold text-sm">Created</TableHead>
              <TableHead className="w-[70px] text-right font-semibold text-sm">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {templates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-52 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <LayoutTemplate className="h-10 w-10 stroke-[1.5] opacity-40" />
                    <p className="text-base font-medium">No templates found</p>
                    <p className="text-sm max-w-xs">
                      {initialSearch || initialStatus || initialType
                        ? "Try adjusting your filters."
                        : "Create your first email template to get started."}
                    </p>
                    {!initialSearch && !initialStatus && !initialType && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 text-sm gap-1.5"
                        onClick={() => {
                          setSelectedTemplate(null);
                          setDialogOpen(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Template
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              templates.map((tpl) => (
                <TableRow
                  key={tpl.id}
                  className="hover:bg-muted/40 transition-colors"
                >
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <Link
                        href={`/templates/${tpl.id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors text-base"
                      >
                        {tpl.name}
                      </Link>
                      {tpl.previewText && (
                        <span className="text-sm text-muted-foreground line-clamp-1">
                          {tpl.previewText}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {tpl.type === "HTML" ? (
                        <FileText className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <LayoutTemplate className="h-3.5 w-3.5 text-primary" />
                      )}
                      <span className="font-medium text-foreground">
                        {tpl.type}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${TEMPLATE_STATUS_COLORS[tpl.status]}`}
                    >
                      {tpl.status}
                    </span>
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground max-w-[200px]">
                    <span className="truncate block">{tpl.subject}</span>
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(tpl.updatedAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(tpl.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>

                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/templates/${tpl.id}/builder`}
                            className="flex items-center gap-2 cursor-pointer font-medium text-primary"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-primary" />
                            <span>Email Builder</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/templates/${tpl.id}`}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>View Details</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedTemplate(tpl);
                            setDialogOpen(true);
                          }}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDuplicate(tpl)}
                          disabled={duplicatingId === tpl.id}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>
                            {duplicatingId === tpl.id
                              ? "Duplicating..."
                              : "Duplicate"}
                          </span>
                        </DropdownMenuItem>
                        {tpl.status !== "ARCHIVED" && (
                          <DropdownMenuItem
                            onClick={() => setArchiveTarget(tpl)}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Archive</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(tpl)}
                          className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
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

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="text-sm text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{" "}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{" "}
            templates
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm px-2.5"
              disabled={meta.page <= 1}
              onClick={() => updateFilters({ page: String(meta.page - 1) })}
            >
              Previous
            </Button>
            <span className="text-sm px-2 font-medium">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm px-2.5"
              disabled={meta.page >= meta.totalPages}
              onClick={() => updateFilters({ page: String(meta.page + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <TemplateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        template={selectedTemplate}
        onSuccess={() => router.refresh()}
      />

      {/* Archive Confirmation */}
      <AlertDialog
        open={!!archiveTarget}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive &ldquo;{archiveTarget?.name}
              &rdquo;? Archived templates cannot be used in campaigns. You can
              restore it later by setting the status back to Active.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveConfirm}
              disabled={isArchiving}
            >
              {isArchiving ? "Archiving..." : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}
              &rdquo;? This action cannot be undone. Existing campaigns using
              this template will not be affected.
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
