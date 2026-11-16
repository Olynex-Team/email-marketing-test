"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCw,
  TrendingUp,
} from "lucide-react";
import { Progress } from "@repo/ui/components/progress";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { getCampaignOverview } from "../../../../../lib/actions/campaigns";
import type { CampaignOverviewData } from "../../types";

interface CampaignProgressCardProps {
  initialData: CampaignOverviewData;
  campaignId: string;
}

export function CampaignProgressCard({
  initialData,
  campaignId,
}: CampaignProgressCardProps) {
  const [data, setData] = useState<CampaignOverviewData>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshProgress = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await getCampaignOverview(campaignId);
      if (res.success && res.data) {
        setData(res.data);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [campaignId]);

  // Auto poll while campaign is actively sending or queued
  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    if (data.status === "SENDING" || data.status === "QUEUED") {
      const interval = setInterval(() => {
        void refreshProgress();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [data.status, refreshProgress]);

  const { stats } = data;
  const isComplete = data.status === "COMPLETED" || data.status === "SENT";
  const isFailed = data.status === "FAILED";
  const isPaused = data.status === "PAUSED";

  return (
    <Card className="shadow-xs border bg-card">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base font-semibold">
            Delivery Progress
          </CardTitle>
          {data.status === "SENDING" && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refreshProgress}
          disabled={isRefreshing}
          className="h-8 text-sm text-muted-foreground hover:text-foreground"
        >
          <RotateCw
            className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar & Percentage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">
              {stats.percentage}% Delivered
            </span>
            <span className="text-muted-foreground">
              {stats.sent} / {stats.total} Emails Sent
            </span>
          </div>
          <Progress
            value={stats.percentage}
            className={`h-2.5 ${
              isFailed
                ? "bg-destructive/20"
                : isComplete
                  ? "bg-emerald-500/20"
                  : isPaused
                    ? "bg-amber-500/20"
                    : "bg-primary/20"
            }`}
          />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-lg border bg-muted/30 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Send className="h-3.5 w-3.5 text-info" />
              Total Targets
            </span>
            <span className="text-lg font-bold text-foreground tabular-nums">
              {stats.total.toLocaleString()}
            </span>
          </div>

          <div className="p-3 rounded-lg border bg-muted/30 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              Successful
            </span>
            <span className="text-lg font-bold text-success-text tabular-nums">
              {stats.sent.toLocaleString()}
            </span>
          </div>

          <div className="p-3 rounded-lg border bg-muted/30 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 text-destructive" />
              Failed
            </span>
            <span className="text-lg font-bold text-destructive-text tabular-nums">
              {stats.failed.toLocaleString()}
            </span>
          </div>

          <div className="p-3 rounded-lg border bg-muted/30 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-primary" />
              Success Rate
            </span>
            <span className="text-lg font-bold text-foreground tabular-nums">
              {stats.successRate}%
            </span>
          </div>
        </div>

        {/* Status notice */}
        {isPaused && (
          <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Campaign delivery is paused. Future chunk creation is suspended.
              In-flight jobs will finish.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
