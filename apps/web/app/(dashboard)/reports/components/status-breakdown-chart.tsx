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
      textColor: "text-success-text",
      icon: CheckCircle2,
    },
    {
      label: "Failed",
      count: statusBreakdown.failed,
      percentage: failedPct,
      textColor: "text-destructive-text",
      icon: XCircle,
    },
    {
      label: "Queued",
      count: statusBreakdown.queued,
      percentage: queuedPct,
      textColor: "text-warning-text",
      icon: Clock,
    },
    {
      label: "Pending",
      count: statusBreakdown.pending,
      percentage: pendingPct,
      textColor: "text-muted-foreground",
      icon: Hourglass,
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="border-b">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          {statusBreakdown.delivered > 0 && (
            <div
              className="bg-chart-2 transition-all duration-500"
              style={{ width: `${deliveredPct}%` }}
              title={`Delivered: ${statusBreakdown.delivered} (${deliveredPct}%)`}
            />
          )}
          {statusBreakdown.failed > 0 && (
            <div
              className="bg-chart-5 transition-all duration-500"
              style={{ width: `${failedPct}%` }}
              title={`Failed: ${statusBreakdown.failed} (${failedPct}%)`}
            />
          )}
          {statusBreakdown.queued > 0 && (
            <div
              className="bg-chart-4 transition-all duration-500"
              style={{ width: `${queuedPct}%` }}
              title={`Queued: ${statusBreakdown.queued} (${queuedPct}%)`}
            />
          )}
          {statusBreakdown.pending > 0 && (
            <div
              className="bg-muted-foreground/40 transition-all duration-500"
              style={{ width: `${pendingPct}%` }}
              title={`Pending: ${statusBreakdown.pending} (${pendingPct}%)`}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex flex-col rounded-lg border border-border bg-muted/35 p-3"
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{item.label}</span>
                  <Icon className={`h-3.5 w-3.5 ${item.textColor}`} />
                </div>
                <div className="mt-1.5 font-heading text-lg font-semibold text-foreground tabular-nums">
                  {item.count.toLocaleString()}
                </div>
                <div
                  className={`mt-0.5 text-xs font-medium tabular-nums ${item.textColor}`}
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
