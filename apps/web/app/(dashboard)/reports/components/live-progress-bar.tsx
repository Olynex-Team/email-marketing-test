"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Progress } from "@repo/ui/components/progress";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { getLiveCampaignProgress } from "../../../../lib/actions/reports";
import type { LiveCampaignProgressResponse } from "@repo/validation";

interface LiveProgressBarProps {
  campaignId: string;
  initialData?: LiveCampaignProgressResponse | null;
  onComplete?: () => void;
}

export function LiveProgressBar({
  campaignId,
  initialData,
  onComplete,
}: LiveProgressBarProps) {
  const [progress, setProgress] = useState<LiveCampaignProgressResponse | null>(
    initialData || null,
  );

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    const fetchProgress = async () => {
      try {
        const res = await getLiveCampaignProgress(campaignId);
        if (res.success && res.data) {
          setProgress(res.data);
          if (res.data.isComplete && onComplete) {
            onComplete();
          }
        }
      } catch (err) {
        console.error("Failed to poll campaign progress", err);
      }
    };

    if (
      !progress ||
      progress.status === "SENDING" ||
      progress.status === "QUEUED" ||
      !progress.isComplete
    ) {
      fetchProgress();
      intervalId = setInterval(fetchProgress, 3000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId, progress?.isComplete, progress?.status, onComplete]);

  if (!progress) return null;

  const isSending =
    progress.status === "SENDING" || progress.status === "QUEUED";

  return (
    <Card size="sm" className="border-primary/25 bg-card">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : progress.status === "COMPLETED" ? (
              <CheckCircle2 className="h-4 w-4 text-success" />
            ) : (
              <AlertCircle className="h-4 w-4 text-warning" />
            )}
            <div>
              <span className="text-base font-semibold text-foreground">
                {isSending
                  ? "Dispatching Campaign..."
                  : `Campaign ${progress.status}`}
              </span>
              <p className="text-sm text-muted-foreground tabular-nums">
                {progress.processedCount.toLocaleString()} of{" "}
                {progress.totalRecipients.toLocaleString()} recipients processed
              </p>
            </div>
          </div>

          <Badge variant="info" className="font-mono tabular-nums">
            {progress.progressPercentage}% Complete
          </Badge>
        </div>

        <Progress value={progress.progressPercentage} />

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-chart-2" />
            {progress.deliveredCount.toLocaleString()} Delivered
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-chart-5" />
            {progress.failedCount.toLocaleString()} Failed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-chart-4" />
            {progress.queuedCount.toLocaleString()} Queued
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
            {progress.pendingCount.toLocaleString()} Pending
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
