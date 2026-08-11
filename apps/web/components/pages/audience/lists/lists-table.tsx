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
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Search,
  Plus,
  MoreHorizontal,
  FileEdit,
  Trash2,
  Eye,
  ListFilter,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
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
import { deleteList } from "../../../../lib/actions/lists";
import { EmptyState } from "../../../ui/EmptyState";
import { ListDialog } from "./list-dialog";
import type { ListT } from "../../../../types/lists";

export function ListsTable({
  lists,
  meta,
}: {
  lists: ListT[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingList, setEditingList] = useState<ListT | null>(null);
  const [deletingList, setDeletingList] = useState<ListT | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      const current = searchParams.get("search") || "";
      if (search !== current) {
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

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleCreateNew = () => {
    setEditingList(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (list: ListT) => {
    setEditingList(list);
    setIsDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingList) return;

    try {
      setIsDeleting(true);
      const res = await deleteList(deletingList.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete list");
      } else {
        toast.success(`List "${deletingList.name}" deleted successfully`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete list");
    } finally {
      setIsDeleting(false);
      setDeletingList(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Controls: Search & Primary Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search lists by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>

        <Button onClick={handleCreateNew} className="gap-2">
          <Plus className="h-4 w-4" />
          Create List
        </Button>
      </div>

      {/* Table Container */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[30%]">Name</TableHead>
              <TableHead className="w-[35%]">Description</TableHead>
              <TableHead className="w-[12%]">Status</TableHead>
              <TableHead className="w-[13%] text-right">
                Total Contacts
              </TableHead>
              <TableHead className="w-[10%] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lists.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <EmptyState
                    title={search ? "No lists found" : "No lists yet"}
                    description={
                      search
                        ? "No mailing lists match your search criteria. Try a different query."
                        : "Create lists to organize your contacts into specific audiences for campaigns."
                    }
                    icon={ListFilter}
                  />
                </TableCell>
              </TableRow>
            ) : (
              lists.map((list) => (
                <TableRow key={list.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/audience/lists/${list.id}`}
                      className="hover:underline text-foreground font-medium"
                    >
                      {list.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-base truncate max-w-xs">
                    {list.description || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        list.status === "ACTIVE" ? "default" : "secondary"
                      }
                    >
                      {list.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {list._count?.contacts ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          disabled={isDeleting && deletingList?.id === list.id}
                        >
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/audience/lists/${list.id}`}
                            className="cursor-pointer flex items-center"
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleEdit(list)}
                          className="cursor-pointer"
                        >
                          <FileEdit className="mr-2 h-4 w-4" />
                          Edit List
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeletingList(list)}
                          className="cursor-pointer text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete List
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
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} lists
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

      {/* Create / Edit Dialog */}
      <ListDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={() => router.refresh()}
        list={editingList}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!deletingList}
        onOpenChange={(open) => !open && setDeletingList(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete List</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the list &quot;
              {deletingList?.name}&quot;? All contacts will remain in your
              audience, but will be removed from this list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete List"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
