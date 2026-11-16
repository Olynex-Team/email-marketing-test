"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  AlertCircle,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { EmptyState } from "../../../components/ui/EmptyState";

export interface TransactionalEmailLogItem {
  id: string;
  fromEmail?: string;
  toEmail?: string;
  to?: string;
  subject: string;
  status: string;
  errorMessage?: string | null;
  providerMessageId?: string | null;
  createdAt: string;
}

interface TransactionalHistoryClientProps {
  items: TransactionalEmailLogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function TransactionalHistoryClient({
  items,
  total,
  page,
  limit,
  totalPages,
}: TransactionalHistoryClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedItem, setSelectedItem] =
    useState<TransactionalEmailLogItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const recipient = (item.toEmail || item.to || "").toLowerCase();
      const subject = (item.subject || "").toLowerCase();
      const matchesSearch =
        !q || recipient.includes(q) || subject.includes(q);
      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [items, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Filter by recipient or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9"
          />
        </div>
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="QUEUED">Queued</SelectItem>
              <SelectItem value="SENDING">Sending</SelectItem>
              <SelectItem value="SENT">Sent</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="BOUNCED">Bounced</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <span className="whitespace-nowrap text-sm font-medium text-muted-foreground tabular-nums">
            {total.toLocaleString()} total
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>To</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sent At</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((item) => {
              const recipient = item.toEmail || item.to || "—";
              return (
                <TableRow
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedItem(item)}
                >
                  <TableCell className="font-medium text-foreground">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="max-w-[220px] truncate">{recipient}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="block max-w-[320px] truncate text-foreground">
                      {item.subject}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {new Date(item.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItem(item);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredItems.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    compact
                    icon={Mail}
                    title={
                      items.length === 0
                        ? "No transactional emails yet"
                        : "No matching records"
                    }
                    description={
                      items.length === 0
                        ? "API-triggered transactional dispatches will appear here with provider receipts."
                        : "Try clearing the search query or selecting a different delivery status."
                    }
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground tabular-nums">
          <div>
            Page {page} of {totalPages} (showing up to {limit} per page)
          </div>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactional-history?page=${page - 1}`}>
                  <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                  Previous
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Previous
              </Button>
            )}
            {page < totalPages ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactional-history?page=${page + 1}`}>
                  Next
                  <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={!!selectedItem}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Transactional Delivery Details</DialogTitle>
            <DialogDescription>
              Full delivery trace and provider metadata.
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-2.5 pt-2 text-[15px]">
              <div className="grid grid-cols-3 gap-2 border-b border-border py-2">
                <span className="font-medium text-muted-foreground">From</span>
                <span className="col-span-2 break-all font-mono text-sm text-foreground">
                  {selectedItem.fromEmail || "Default"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-border py-2">
                <span className="font-medium text-muted-foreground">To</span>
                <span className="col-span-2 break-all font-mono text-sm text-foreground">
                  {selectedItem.toEmail || selectedItem.to || "—"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-border py-2">
                <span className="font-medium text-muted-foreground">
                  Subject
                </span>
                <span className="col-span-2 text-foreground">
                  {selectedItem.subject}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-border py-2">
                <span className="font-medium text-muted-foreground">
                  Status
                </span>
                <div className="col-span-2">
                  <StatusBadge status={selectedItem.status} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-border py-2">
                <span className="font-medium text-muted-foreground">
                  Message ID
                </span>
                <span className="col-span-2 break-all font-mono text-sm text-foreground">
                  {selectedItem.providerMessageId || selectedItem.id}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-2">
                <span className="font-medium text-muted-foreground">
                  Timestamp
                </span>
                <span className="col-span-2 text-sm text-foreground tabular-nums">
                  {new Date(selectedItem.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedItem.errorMessage && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-subtle p-3 text-sm text-destructive-text">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="break-all">{selectedItem.errorMessage}</span>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
