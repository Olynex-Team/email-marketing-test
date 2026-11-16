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
  ListFilter,
  Users,
  FormInput,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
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
import { FormDialog } from "./form-dialog";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { deleteForm } from "../../../../lib/actions/forms";
import type { Form, FormsResponse } from "../types";

interface FormsTableProps {
  initialData: FormsResponse;
  initialSearch?: string;
  initialStatus?: string;
}

export function FormsTable({
  initialData,
  initialSearch = "",
  initialStatus = "",
}: FormsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(initialSearch);
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Form | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const forms = initialData.data || [];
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
    router.push(`/forms?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: search.trim() || undefined, page: "1" });
  };

  const handleStatusChange = (status: string) => {
    updateFilters({ status: status || undefined, page: "1" });
  };

  const handlePageChange = (page: number) => {
    updateFilters({ page: page.toString() });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteForm(deleteTarget.id);
      if (res.success) {
        toast.success(`Form "${deleteTarget.name}" deleted successfully.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete form.");
      }
    } catch {
      toast.error("An error occurred while deleting the form.");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search forms by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </form>

          <Select
            value={initialStatus || "ALL"}
            onValueChange={(value) =>
              handleStatusChange(value === "ALL" ? "" : value)
            }
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="ARCHIVED">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={() => {
            setSelectedForm(null);
            setDialogOpen(true);
          }}
          size="sm"
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Create Form</span>
        </Button>
      </div>

      {/* Forms Table */}
      <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold text-sm">Form Name</TableHead>
              <TableHead className="font-semibold text-sm">Status</TableHead>
              <TableHead className="font-semibold text-sm">
                List & Tags
              </TableHead>
              <TableHead className="font-semibold text-sm">
                Submissions
              </TableHead>
              <TableHead className="font-semibold text-sm">
                Created At
              </TableHead>
              <TableHead className="w-[70px] text-right font-semibold text-sm">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {forms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <FormInput className="h-10 w-10 stroke-[1.5] opacity-40" />
                    <p className="text-base font-medium">No forms found</p>
                    <p className="text-sm max-w-sm">
                      {initialSearch || initialStatus
                        ? "Try adjusting your search query or filter."
                        : "Create your first signup form to collect subscribers automatically."}
                    </p>
                    {!initialSearch && !initialStatus && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 text-sm gap-1.5"
                        onClick={() => {
                          setSelectedForm(null);
                          setDialogOpen(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Form
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              forms.map((form) => (
                <TableRow
                  key={form.id}
                  className="hover:bg-muted/40 transition-colors"
                >
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <Link
                        href={`/forms/${form.id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors text-[15px]"
                      >
                        {form.name}
                      </Link>
                      {form.description && (
                        <span className="text-sm text-muted-foreground line-clamp-1">
                          {form.description}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={form.status} />
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-col gap-1 text-sm">
                      {form.list ? (
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <ListFilter className="h-3.5 w-3.5 text-primary" />
                          <span className="font-medium text-foreground">
                            {form.list.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic text-sm">
                          No list
                        </span>
                      )}

                      {form.tagObjects && form.tagObjects.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {form.tagObjects.map((tag) => (
                            <Badge
                              key={tag.id}
                              variant="outline"
                              className="gap-1.5 font-normal bg-card text-foreground"
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{
                                  backgroundColor: tag.color || "#3b82f6",
                                }}
                              />
                              <span>{tag.name}</span>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground tabular-nums">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-semibold text-foreground">
                        {form.submissions || 0}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {new Date(form.createdAt).toLocaleDateString(undefined, {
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
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/forms/${form.id}`}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>View Details</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedForm(form);
                            setDialogOpen(true);
                          }}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Edit Form</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(form)}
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

      {/* Pagination Footer */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="text-sm text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{" "}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} forms
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm px-2.5"
              disabled={meta.page <= 1}
              onClick={() => handlePageChange(meta.page - 1)}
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
              onClick={() => handlePageChange(meta.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        form={selectedForm}
        onSuccess={() => router.refresh()}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Form</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}
              &rdquo;? This form will no longer accept submissions. Existing
              contacts will remain in your audience.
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
