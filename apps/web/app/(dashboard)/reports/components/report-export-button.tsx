"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/components/button";
import { useToast } from "@repo/ui/hooks/use-toast";
import { Download, Loader2 } from "lucide-react";

interface ReportExportButtonProps {
  campaignId: string;
  campaignName?: string;
  status?: string;
}

export function ReportExportButton({
  campaignId,
  campaignName = "campaign",
  status,
}: ReportExportButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    try {
      setDownloading(true);
      const query = status ? `?status=${status}` : "";
      const response = await fetch(
        `/api/reports/campaigns/${campaignId}/export${query}`,
      );

      if (!response.ok) {
        throw new Error("Export download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `campaign_report_${campaignName.replace(/[^a-zA-Z0-9]/g, "_")}_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Report downloaded",
        description: "Campaign CSV report has been saved to your device.",
        variant: "success",
      });
    } catch (err) {
      console.error("Failed to export campaign report", err);
      toast({
        title: "Export failed",
        description: "Could not download the campaign report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={downloading}
      onClick={handleExport}
    >
      {downloading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      <span>{downloading ? "Exporting CSV..." : "Export Report"}</span>
    </Button>
  );
}
