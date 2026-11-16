"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Upload,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Textarea } from "@repo/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { StatusBadge } from "../../../ui/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { apiFetch } from "../../../../lib/api";
import {
  createSuppression,
  exportSuppressions,
  restoreSuppression,
  type SuppressionReasonType,
  type SuppressionRecordItem,
} from "../../../../lib/actions/suppressions";

const REASONS: Array<{ value: SuppressionReasonType; label: string }> = [
  { value: "MANUAL", label: "Manual Suppression" },
  { value: "UNSUBSCRIBED", label: "Unsubscribed" },
  { value: "HARD_BOUNCE", label: "Hard Bounce" },
  { value: "COMPLAINT", label: "Spam Complaint" },
  { value: "DOMAIN", label: "Domain Block" },
  { value: "SYSTEM", label: "System" },
];

/**
 * Audience suppression list manager: search, filter by reason, add single/CSV suppressions,
 * export suppression lists, and restore suppressed addresses when appropriate.
 */
export function SuppressionsClient({
  items,
  total,
  initialSearch = "",
  initialReason = "",
  currentPage = 1,
  pageSize = 50,
}: {
  items: SuppressionRecordItem[];
  total: number;
  initialSearch?: string;
  initialReason?: string;
  currentPage?: number;
  pageSize?: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(initialSearch);
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [isImportOpen, setIsImportOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [reason, setReason] = React.useState<SuppressionReasonType>("MANUAL");
  const [notes, setNotes] = React.useState("");
  const [csvEmailsText, setCsvEmailsText] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const updateQuery = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v);
      else params.delete(k);
    });
    router.push(`/audience/suppressions?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateQuery({ search: search.trim() || undefined, page: "1" });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const res = await createSuppression({
        email: email.trim(),
        reason,
        notes: notes.trim() || undefined,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error || "Failed to add suppression.",
        });
        return;
      }
      setIsAddOpen(false);
      setEmail("");
      setNotes("");
      setFeedback({
        type: "success",
        message: "Email address added to workspace suppression list.",
      });
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvEmailsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const csvBody = ["email,reason", ...lines.map((em) => `${em},MANUAL`)].join(
      "\n",
    );
    const dataUri = `data:text/csv;base64,${btoa(csvBody)}`;
    setFeedback(null);
    setIsSubmitting(true);
    try {
      await apiFetch("/suppressions/import", {
        method: "POST",
        body: JSON.stringify({
          fileUrl: dataUri,
          mapping: { email: "email", reason: "reason" },
        }),
      });
      setIsImportOpen(false);
      setCsvEmailsText("");
      setFeedback({
        type: "success",
        message: `Queued bulk import for ${lines.length} suppressed address(es).`,
      });
      router.refresh();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to queue suppression CSV.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async (id: string) => {
    setFeedback(null);
    setRestoringId(id);
    try {
      const res = await restoreSuppression(id);
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error || "Failed to restore address.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: "Suppression record deactivated (address restored).",
      });
      router.refresh();
    } finally {
      setRestoringId(null);
    }
  };

  const handleExport = async () => {
    setFeedback(null);
    setIsExporting(true);
    try {
      const res = await exportSuppressions({
        reason: (initialReason as SuppressionReasonType) || undefined,
        search: initialSearch || undefined,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error || "Failed to export suppressions.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Suppression export job queued (Job ID: ${res.jobId}).`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/20 bg-destructive-subtle text-destructive-text"
              : "border-success/25 bg-success-subtle text-success-text"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search suppressed email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </form>

          <Select
            value={initialReason || "ALL"}
            onValueChange={(value) =>
              updateQuery({
                reason: value === "ALL" ? undefined : value,
                page: "1",
              })
            }
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Reasons</SelectItem>
              {REASONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-1.5 h-4 w-4" />
            )}
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportOpen(true)}
          >
            <Upload className="mr-1.5 h-4 w-4" />
            Bulk Import
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Suppression
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-destructive" />
            Suppressed Addresses ({total.toLocaleString()})
          </CardTitle>
          <CardDescription>
            Global and workspace-level opt-outs, hard bounces, spam complaints, and manual blocks are excluded from every campaign send.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Suppressed At</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-28 text-center text-muted-foreground"
                  >
                    No suppression records match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium font-mono text-xs">
                      {item.email}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={item.reason}
                        variantOverride={
                          item.reason === "COMPLAINT" ||
                          item.reason === "HARD_BOUNCE"
                            ? "destructive"
                            : "neutral"
                        }
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {item.source}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={item.active ? "ACTIVE" : "INACTIVE"}
                        label={item.active ? "Active" : "Restored"}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {new Date(item.suppressedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[220px] truncate">
                      {item.notes || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.active && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={restoringId === item.id}
                          onClick={() => handleRestore(item.id)}
                        >
                          {restoringId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              <RotateCcw className="mr-1 h-3.5 w-3.5" />
                              Restore
                            </>
                          )}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
              <span className="text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => updateQuery({ page: String(currentPage - 1) })}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateQuery({ page: String(currentPage + 1) })}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add Email to Suppression List</DialogTitle>
              <DialogDescription>
                Blocked addresses will never receive marketing campaigns from this workspace.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="supp-email">Email Address</Label>
                <Input
                  id="supp-email"
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supp-reason">Reason</Label>
                <Select
                  value={reason}
                  onValueChange={(value) =>
                    setReason(value as SuppressionReasonType)
                  }
                >
                  <SelectTrigger id="supp-reason">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REASONS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supp-notes">Notes (Optional)</Label>
                <Input
                  id="supp-notes"
                  placeholder="e.g. Requested opt-out via support ticket"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Suppress Email
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent>
          <form onSubmit={handleBulkImport} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Bulk Import Suppressions</DialogTitle>
              <DialogDescription>
                Paste one email address per line to add them as manual suppressions.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="supp-csv">Email List</Label>
              <Textarea
                id="supp-csv"
                rows={6}
                required
                placeholder={"alice@example.com\nbob@example.com"}
                value={csvEmailsText}
                onChange={(e) => setCsvEmailsText(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsImportOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Queue Import
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
