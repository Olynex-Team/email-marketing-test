'use client';

import React, { useState } from 'react';
import { Button } from '@repo/ui/components/button';
import { Download, Loader2 } from 'lucide-react';

interface ReportExportButtonProps {
  campaignId: string;
  campaignName?: string;
  status?: string;
}

export function ReportExportButton({
  campaignId,
  campaignName = 'campaign',
  status,
}: ReportExportButtonProps) {
  const [downloading, setDownloading] = useState(false);

  const handleExport = async () => {
    try {
      setDownloading(true);
      const query = status ? `?status=${status}` : '';
      const response = await fetch(
        `/api/reports/campaigns/${campaignId}/export${query}`,
      );

      if (!response.ok) {
        throw new Error('Export download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campaign_report_${campaignName.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to export campaign report', err);
      alert('Failed to download report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5 h-9 text-sm font-medium"
      disabled={downloading}
      onClick={handleExport}
    >
      {downloading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      <span>{downloading ? 'Exporting CSV...' : 'Export Report'}</span>
    </Button>
  );
}
