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
import { Checkbox } from "@repo/ui/components/checkbox";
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
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  MoreHorizontal,
  FileEdit,
  Trash2,
  Eye,
  Download,
  Upload,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import { useToast } from "@repo/ui/hooks/use-toast";
import {
  deleteContact,
  bulkDeleteContacts,
  exportContacts,
} from "../../../../lib/actions/contacts";
import { EmptyState } from "../../../ui/EmptyState";
import { StatusBadge } from "../../../ui/StatusBadge";
import { ExportProgressModal } from "./export-progress-modal";
import { ContactsMeta, ContactT } from "@/types/contacts";

export function ContactsTable({
  contacts,
  meta,
}: {
  contacts: ContactT[];
  meta: ContactsMeta;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [exportJobId, setExportJobId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportTitle, setExportTitle] = useState("Export Contacts");
  const [isExporting, setIsExporting] = useState(false);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const allSelected =
    contacts.length > 0 && selectedIds.size === contacts.length;
  const someSelected =
    selectedIds.size > 0 && selectedIds.size < contacts.length;

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map((c) => c.id)));
    }
  };

  const toggleOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleExportAll = async () => {
    try {
      setIsExporting(true);
      const res = await exportContacts();
      if (res.success && res.jobId) {
        setExportJobId(res.jobId);
        setExportTitle("Export All Contacts");
        setIsExportModalOpen(true);
      } else {
        toast({
          title: "Export failed",
          description: res.error || "Failed to start export",
          variant: "destructive",
        });
      }
    } catch (err: unknown) {
      toast({
        title: "Export failed",
        description: err instanceof Error ? err.message : "Export failed",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSelected = async () => {
    if (selectedIds.size === 0) return;
    try {
      setIsExporting(true);
      const res = await exportContacts(Array.from(selectedIds));
      if (res.success && res.jobId) {
        setExportJobId(res.jobId);
        setExportTitle(
          `Export ${selectedIds.size} Selected Contact${selectedIds.size === 1 ? "" : "s"}`,
        );
        setIsExportModalOpen(true);
      } else {
        toast({
          title: "Export failed",
          description: res.error || "Failed to start export",
          variant: "destructive",
        });
      }
    } catch (err: unknown) {
      toast({
        title: "Export failed",
        description: err instanceof Error ? err.message : "Export failed",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const confirmBulkDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await bulkDeleteContacts(Array.from(selectedIds));
      if (res.success) {
        toast({
          title: "Contacts deleted",
          description: `${res.count} contacts deleted successfully.`,
          variant: "success",
        });
        setSelectedIds(new Set());
      } else {
        toast({
          title: "Delete failed",
          description: res.error || "Failed to delete selected contacts.",
          variant: "destructive",
        });
      }
    } finally {
      setIsDeleting(false);
      setIsBulkDeleteOpen(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const current = new URLSearchParams(searchParams.toString());
      if (search) {
        current.set("search", search);
        current.set("page", "1");
      } else {
        current.delete("search");
      }
      const searchStr = current.toString();
      const newUrl = `/audience/contacts${searchStr ? `?${searchStr}` : ""}`;
      const currentUrl = `/audience/contacts${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      if (newUrl !== currentUrl) {
        router.push(newUrl);
      }
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handlePageChange = (newPage: number) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()));
    current.set("page", newPage.toString());
    router.push(`/audience/contacts?${current.toString()}`);
  };

  const confirmSingleDelete = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await deleteContact(pendingDeleteId);
      if (res.success) {
        toast({
          title: "Contact deleted",
          description: "The subscriber has been removed.",
          variant: "success",
        });
      } else {
        toast({
          title: "Delete failed",
          description: res.error || "Unable to delete contact.",
          variant: "destructive",
        });
      }
    } finally {
      setIsDeleting(false);
      setPendingDeleteId(null);
    }
  };

  return (
    <div className="space-y-4">
      {exportJobId && (
        <ExportProgressModal
          jobId={exportJobId}
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          title={exportTitle}
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSelected}
                disabled={isExporting}
              >
                <Download className="size-4" />
                Export ({selectedIds.size})
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsBulkDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
                Delete ({selectedIds.size})
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportAll}
            disabled={isExporting || contacts.length === 0}
          >
            <Download className="size-4" />
            Export All
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/audience/contacts/import">
              <Upload className="size-4" />
              Import CSV
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/audience/contacts/new">
              <Plus className="size-4" />
              Add Contact
            </Link>
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[44px]">
                <Checkbox
                  aria-label="Select all contacts on page"
                  checked={
                    allSelected ? true : someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={toggleAll}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-[60px] text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-0">
                  <EmptyState
                    icon={Users}
                    title="No contacts found"
                    description={
                      search
                        ? "Try adjusting your search query."
                        : "You haven't added any contacts yet. Add manually or import a CSV list."
                    }
                    actionText={search ? undefined : "Import CSV"}
                    actionHref={
                      search ? undefined : "/audience/contacts/import"
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              contacts.map((contact) => {
                const displayName =
                  contact.firstName || contact.lastName
                    ? `${contact.firstName || ""} ${contact.lastName || ""}`.trim()
                    : "—";
                return (
                  <TableRow
                    key={contact.id}
                    data-state={
                      selectedIds.has(contact.id) ? "selected" : undefined
                    }
                  >
                    <TableCell>
                      <Checkbox
                        aria-label={`Select ${contact.email}`}
                        checked={selectedIds.has(contact.id)}
                        onCheckedChange={() => toggleOne(contact.id)}
                      />
                    </TableCell>
                    <TableCell className="font-medium text-foreground">
                      <Link
                        href={`/audience/contacts/${contact.id}`}
                        className="hover:text-primary hover:underline transition-colors"
                      >
                        {displayName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {contact.email}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {contact.company || "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={contact.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {new Date(contact.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${contact.email}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/audience/contacts/${contact.id}`}>
                              <Eye />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/audience/contacts/${contact.id}/edit`}>
                              <FileEdit />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setPendingDeleteId(contact.id)}
                          >
                            <Trash2 />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <div>
            Showing {(meta.page - 1) * meta.limit + 1} to{" "}
            {Math.min(meta.page * meta.limit, meta.total)} of{" "}
            {meta.total.toLocaleString()} contacts
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => handlePageChange(meta.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => handlePageChange(meta.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Single Contact Delete Confirmation */}
      <AlertDialog
        open={Boolean(pendingDeleteId)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Contact</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this contact? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmSingleDelete();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete Contact"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Contacts Delete Confirmation */}
      <AlertDialog open={isBulkDeleteOpen} onOpenChange={setIsBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} Contact
              {selectedIds.size === 1 ? "" : "s"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the selected contacts from your
              audience and unsubscribe lists. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmBulkDelete();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete Selected"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
