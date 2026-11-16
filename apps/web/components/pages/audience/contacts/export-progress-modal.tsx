"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Progress } from "@repo/ui/components/progress";
import { Button } from "@repo/ui/components/button";
import { getExportJobStatus } from "../../../../lib/actions/contacts";
import { API_URL } from "../../../../lib/api";
import { CheckCircle2, Download, Loader2, XCircle } from "lucide-react";

interface ExportProgressModalProps {
  jobId: string;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

export function ExportProgressModal({
  jobId,
  isOpen,
  onClose,
  title = "Exporting Contacts",
}: ExportProgressModalProps) {
  const [status, setStatus] = useState<
    "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED"
  >("PENDING");
  const [processed, setProcessed] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const hasAutoDownloaded = useRef(false);

  const downloadFile = useCallback(async () => {
    try {
      setIsDownloading(true);
      const downloadUrl = `${API_URL}/contacts/export/${jobId}/download`;
      const res = await fetch(downloadUrl, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Failed to download export file");
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `contacts-export-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Error downloading file",
      );
    } finally {
      setIsDownloading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (!isOpen || !jobId) return;

    hasAutoDownloaded.current = false;
    setStatus("PENDING");
    setProcessed(0);
    setTotalRows(0);
    setErrorMessage(null);

    const interval = setInterval(async () => {
      const res = await getExportJobStatus(jobId);
      if (res.success && res.data) {
        const job = res.data;
        setStatus(
          job.status as "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED",
        );
        setProcessed(job.processed || 0);
        setTotalRows(job.totalRows || 0);

        if (job.status === "COMPLETED") {
          clearInterval(interval);
          if (!hasAutoDownloaded.current) {
            hasAutoDownloaded.current = true;
            void downloadFile();
          }
        } else if (job.status === "FAILED") {
          clearInterval(interval);
          setErrorMessage("Export failed while processing in worker");
        }
      } else {
        setErrorMessage(res.error || "Failed to check export status");
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, jobId, downloadFile]);

  const progressPercentage =
    totalRows > 0
      ? Math.min(100, Math.round((processed / totalRows) * 100))
      : 15;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {status === "COMPLETED"
              ? "Your contacts export is ready."
              : status === "FAILED"
                ? "An error occurred while preparing the export."
                : "Please wait while your CSV export is generated."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          {status === "FAILED" ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <div className="mb-3 rounded-full bg-destructive-subtle p-3 text-destructive-text">
                <XCircle className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-destructive-text">
                Export Failed
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {errorMessage ||
                  "Unable to generate export file. Please try again."}
              </p>
            </div>
          ) : status === "COMPLETED" ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <div className="mb-3 rounded-full bg-success-subtle p-3 text-success-text">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-success-text">
                Export Ready
              </p>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {totalRows.toLocaleString()} contact
                {totalRows === 1 ? "" : "s"} exported successfully.
              </p>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-muted-foreground">
                    {status === "PENDING" ? "Queued..." : "Exporting..."}
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {totalRows > 0
                      ? `${processed.toLocaleString()} / ${totalRows.toLocaleString()}`
                      : `${processed.toLocaleString()} processed`}
                  </span>
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {status === "COMPLETED" ? (
            <>
              <Button
                variant="outline"
                onClick={downloadFile}
                disabled={isDownloading}
              >
                <Download className="size-4" />
                {isDownloading ? "Downloading..." : "Download Again"}
              </Button>
              <Button onClick={onClose}>Done</Button>
            </>
          ) : status === "FAILED" ? (
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Run in Background
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
