import React from "react";
import { Mail, Activity, Send, Target, Percent } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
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

  const usagePercent = Math.min((quota.emailsUsed / quota.emailLimit) * 100, 100);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Transactional Sent
            </CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.sent}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Delivered
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.delivered}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.deliveryRate}% delivery rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Opened
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.opened}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.openRate}% open rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Quota Usage
            </CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {quota.emailsUsed.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">/ {quota.emailLimit.toLocaleString()}</span>
            </div>
            <Progress value={usagePercent} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
