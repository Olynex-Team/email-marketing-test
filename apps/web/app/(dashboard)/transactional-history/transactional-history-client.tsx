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
import { Badge } from "@repo/ui/components/badge";
import { Input } from "@repo/ui/components/input";
import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";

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

function statusBadgeVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "DELIVERED":
    case "SENT":
      return "default";
    case "QUEUED":
    case "SENDING":
      return "secondary";
    case "FAILED":
    case "BOUNCED":
    case "COMPLAINED":
      return "destructive";
    default:
      return "outline";
  }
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter by recipient or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="QUEUED">Queued</option>
            <option value="SENDING">Sending</option>
            <option value="SENT">Sent</option>
            <option value="DELIVERED">Delivered</option>
            <option value="BOUNCED">Bounced</option>
            <option value="FAILED">Failed</option>
          </select>
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {total.toLocaleString()} total
          </span>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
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
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate max-w-[220px]">{recipient}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="truncate block max-w-[300px]">
                      {item.subject}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant(item.status)}>
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={() => setSelectedItem(item)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  {items.length === 0
                    ? "No transactional emails sent yet."
                    : "No matching transactional emails on this page."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>
            Page {page} of {totalPages} (showing up to {limit} per page)
          </div>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactional-history?page=${page - 1}`}>
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
            )}
            {page < totalPages ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactional-history?page=${page + 1}`}>
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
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
            <div className="space-y-3 text-sm pt-2">
              <div className="grid grid-cols-3 gap-2 py-1 border-b">
                <span className="text-muted-foreground font-medium">From</span>
                <span className="col-span-2 font-mono text-xs break-all">
                  {selectedItem.fromEmail || "Default"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b">
                <span className="text-muted-foreground font-medium">To</span>
                <span className="col-span-2 font-mono text-xs break-all">
                  {selectedItem.toEmail || selectedItem.to || "—"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b">
                <span className="text-muted-foreground font-medium">Subject</span>
                <span className="col-span-2">{selectedItem.subject}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b">
                <span className="text-muted-foreground font-medium">Status</span>
                <div className="col-span-2">
                  <Badge variant={statusBadgeVariant(selectedItem.status)}>
                    {selectedItem.status}
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b">
                <span className="text-muted-foreground font-medium">
                  Message ID
                </span>
                <span className="col-span-2 font-mono text-xs break-all">
                  {selectedItem.providerMessageId || selectedItem.id}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1">
                <span className="text-muted-foreground font-medium">Timestamp</span>
                <span className="col-span-2">
                  {new Date(selectedItem.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedItem.errorMessage && (
                <div className="p-3 rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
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
