import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import { CheckCircle2, XCircle, Clock, Hourglass } from "lucide-react";

interface StatusBreakdownChartProps {
  statusBreakdown: {
    delivered: number;
    failed: number;
    queued: number;
    pending: number;
  };
  totalRecipients: number;
  title?: string;
}

export function StatusBreakdownChart({
  statusBreakdown,
  totalRecipients,
  title = "Recipient Status Breakdown",
}: StatusBreakdownChartProps) {
  const total = Math.max(1, totalRecipients);

  const deliveredPct = ((statusBreakdown.delivered / total) * 100).toFixed(1);
  const failedPct = ((statusBreakdown.failed / total) * 100).toFixed(1);
  const queuedPct = ((statusBreakdown.queued / total) * 100).toFixed(1);
  const pendingPct = ((statusBreakdown.pending / total) * 100).toFixed(1);

  const items = [
    {
      label: "Delivered",
      count: statusBreakdown.delivered,
      percentage: deliveredPct,
      color: "bg-emerald-500",
      textColor: "text-emerald-600 dark:text-emerald-400",
      borderColor: "border-emerald-500/20",
      icon: CheckCircle2,
    },
    {
      label: "Failed",
      count: statusBreakdown.failed,
      percentage: failedPct,
      color: "bg-rose-500",
      textColor: "text-rose-600 dark:text-rose-400",
      borderColor: "border-rose-500/20",
      icon: XCircle,
    },
    {
      label: "Queued",
      count: statusBreakdown.queued,
      percentage: queuedPct,
      color: "bg-amber-500",
      textColor: "text-amber-600 dark:text-amber-400",
      borderColor: "border-amber-500/20",
      icon: Clock,
    },
    {
      label: "Pending",
      count: statusBreakdown.pending,
      percentage: pendingPct,
      color: "bg-slate-400",
      textColor: "text-slate-600 dark:text-slate-400",
      borderColor: "border-slate-500/20",
      icon: Hourglass,
    },
  ];

  return (
    <Card className="border-border/60 bg-card/50 shadow-sm backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Multi-segment distribution bar */}
        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted/60">
          {statusBreakdown.delivered > 0 && (
            <div
              className="bg-emerald-500 transition-all duration-500"
              style={{ width: `${deliveredPct}%` }}
              title={`Delivered: ${statusBreakdown.delivered} (${deliveredPct}%)`}
            />
          )}
          {statusBreakdown.failed > 0 && (
            <div
              className="bg-rose-500 transition-all duration-500"
              style={{ width: `${failedPct}%` }}
              title={`Failed: ${statusBreakdown.failed} (${failedPct}%)`}
            />
          )}
          {statusBreakdown.queued > 0 && (
            <div
              className="bg-amber-500 transition-all duration-500"
              style={{ width: `${queuedPct}%` }}
              title={`Queued: ${statusBreakdown.queued} (${queuedPct}%)`}
            />
          )}
          {statusBreakdown.pending > 0 && (
            <div
              className="bg-slate-400 transition-all duration-500"
              style={{ width: `${pendingPct}%` }}
              title={`Pending: ${statusBreakdown.pending} (${pendingPct}%)`}
            />
          )}
        </div>

        {/* Detailed Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex flex-col rounded-lg border border-border/50 bg-background/50 p-3"
              >
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{item.label}</span>
                  <Icon className={`h-3.5 w-3.5 ${item.textColor}`} />
                </div>
                <div className="mt-2 text-lg font-bold text-foreground">
                  {item.count.toLocaleString()}
                </div>
                <div
                  className={`mt-0.5 text-sm font-semibold ${item.textColor}`}
                >
                  {item.percentage}%
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
