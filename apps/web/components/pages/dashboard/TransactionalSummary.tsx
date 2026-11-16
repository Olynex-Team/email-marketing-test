import React from "react";
import { Activity, Send, Target, Percent } from "lucide-react";
import { Card, CardContent } from "@repo/ui/components/card";
import { Progress } from "@repo/ui/components/progress";

interface TransactionalMetrics {
  sent: number;
  delivered: number;
  bounced: number;
  complained: number;
  opened: number;
  deliveryRate: number;
  bounceRate: number;
  complaintRate: number;
  openRate: number;
}

interface Quota {
  periodStart: string;
  periodEnd: string;
  emailsUsed: number;
  emailLimit: number;
}

export function TransactionalSummary({
  metrics,
  quota,
}: {
  metrics: TransactionalMetrics | null;
  quota: Quota | null;
}) {
  if (!metrics || !quota) return null;

  const safeLimit = Math.max(1, quota.emailLimit);
  const usagePercent = Math.min((quota.emailsUsed / safeLimit) * 100, 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">
          Transactional Delivery &amp; Quota
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm" className="transition-shadow hover:shadow-sm">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Transactional Sent
              </span>
              <Send className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {metrics.sent.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="transition-shadow hover:shadow-sm">
          <CardContent className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Delivered
              </span>
              <Activity className="h-4 w-4 text-success" />
            </div>
            <div className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {metrics.delivered.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">
              {metrics.deliveryRate}% delivery rate
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="transition-shadow hover:shadow-sm">
          <CardContent className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Opened
              </span>
              <Target className="h-4 w-4 text-info" />
            </div>
            <div className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {metrics.opened.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">
              {metrics.openRate}% open rate
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="transition-shadow hover:shadow-sm">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Monthly Quota Usage
              </span>
              <Percent className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {quota.emailsUsed.toLocaleString()}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {quota.emailLimit.toLocaleString()}
              </span>
            </div>
            <Progress value={usagePercent} className="h-2" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
