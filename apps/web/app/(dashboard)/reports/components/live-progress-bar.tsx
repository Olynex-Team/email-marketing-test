"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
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
  const [isLoading, setIsLoading] = useState(false);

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

    // If campaign is sending/queued, poll every 3 seconds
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
    <Card className="border border-primary/20 bg-primary/5 backdrop-blur-sm">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : progress.status === "COMPLETED" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-500" />
            )}
            <div>
              <span className="text-base font-semibold text-foreground">
                {isSending
                  ? "Sending in Progress..."
                  : `Campaign ${progress.status}`}
              </span>
              <p className="text-sm text-muted-foreground">
                {progress.processedCount} of {progress.totalRecipients}{" "}
                recipients processed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="bg-background/80 font-mono text-sm font-semibold"
            >
              {progress.progressPercentage}% Complete
            </Badge>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted/70">
          <div
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${progress.progressPercentage}%` }}
          />
        </div>

        {/* Breakdown chips */}
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {progress.deliveredCount} Delivered
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {progress.failedCount} Failed
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {progress.queuedCount} Queued
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            {progress.pendingCount} Pending
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
