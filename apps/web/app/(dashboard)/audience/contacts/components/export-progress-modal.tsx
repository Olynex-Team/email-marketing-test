'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { Button } from '@repo/ui/components/button';
import { getExportJobStatus } from '../../../../../lib/actions/contacts';
import { API_URL } from '../../../../../lib/api';
import { CheckCircle2, Download, Loader2, XCircle, X } from 'lucide-react';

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
  title = 'Exporting Contacts',
}: ExportProgressModalProps) {
  const [status, setStatus] = useState<
    'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  >('PENDING');
  const [processed, setProcessed] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const hasAutoDownloaded = useRef(false);

  const downloadFile = useCallback(async () => {
    try {
      setIsDownloading(true);
      const downloadUrl = `${API_URL}/contacts/export/${jobId}/download`;
      const res = await fetch(downloadUrl, { credentials: 'include' });
      if (!res.ok) {
        throw new Error('Failed to download export file');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `contacts-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Error downloading file',
      );
    } finally {
      setIsDownloading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (!isOpen || !jobId) return;

    hasAutoDownloaded.current = false;
    setStatus('PENDING');
    setProcessed(0);
    setTotalRows(0);
    setErrorMessage(null);

    const interval = setInterval(async () => {
      const res = await getExportJobStatus(jobId);
      if (res.success && res.data) {
        const job = res.data;
        setStatus(
          job.status as 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED',
        );
        setProcessed(job.processed || 0);
        setTotalRows(job.totalRows || 0);

        if (job.status === 'COMPLETED') {
          clearInterval(interval);
          if (!hasAutoDownloaded.current) {
            hasAutoDownloaded.current = true;
            void downloadFile();
          }
        } else if (job.status === 'FAILED') {
          clearInterval(interval);
          setErrorMessage('Export failed while processing in worker');
        }
      } else {
        setErrorMessage(res.error || 'Failed to check export status');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, jobId, downloadFile]);

  if (!isOpen) return null;

  const progressPercentage =
    totalRows > 0
      ? Math.min(100, Math.round((processed / totalRows) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <Card className="w-full max-w-md shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>

        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>
            {status === 'COMPLETED'
              ? 'Your contacts export is complete.'
              : status === 'FAILED'
                ? 'An error occurred during the export.'
                : 'Please wait while your contacts CSV is generated.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 py-2">
          {status === 'FAILED' ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <div className="rounded-full bg-red-100 p-3 text-red-600 dark:bg-red-950/50 dark:text-red-400 mb-3">
                <XCircle className="h-8 w-8" />
              </div>
              <p className="font-semibold text-lg text-destructive">
                Export Failed
              </p>
              <p className="text-base text-muted-foreground mt-1">
                {errorMessage ||
                  'Unable to generate export file. Please try again.'}
              </p>
            </div>
          ) : status === 'COMPLETED' ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <div className="rounded-full bg-green-100 p-3 text-green-600 dark:bg-green-950/50 dark:text-green-400 mb-3">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="font-semibold text-lg text-green-700 dark:text-green-400">
                Export Ready!
              </p>
              <p className="text-base text-muted-foreground mt-1">
                {totalRows} contact{totalRows === 1 ? '' : 's'} exported
                successfully.
              </p>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-center py-2">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-base">
                  <span className="font-medium text-muted-foreground">
                    {status === 'PENDING' ? 'Queued...' : 'Exporting...'}
                  </span>
                  <span className="font-semibold">
                    {totalRows > 0
                      ? `${processed} / ${totalRows}`
                      : `${processed} processed`}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 rounded-full"
                    style={{
                      width: `${totalRows > 0 ? progressPercentage : 20}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-end gap-2 pt-2">
          {status === 'COMPLETED' ? (
            <>
              <Button
                variant="outline"
                onClick={downloadFile}
                disabled={isDownloading}
              >
                <Download className="mr-2 h-4 w-4" />
                {isDownloading ? 'Downloading...' : 'Download Again'}
              </Button>
              <Button onClick={onClose}>Done</Button>
            </>
          ) : status === 'FAILED' ? (
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Run in Background
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
