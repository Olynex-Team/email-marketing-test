"use client";

import * as React from "react";
import { CreditCard, ExternalLink, Loader2, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Progress } from "@repo/ui/components/progress";
import {
  createCheckoutSession,
  createPortalSession,
  type BillingInfo,
  type UsageQuotaInfo,
} from "../../../../lib/actions/billing";

const PLANS: Array<{
  id: "FREE" | "STARTER" | "PRO" | "BUSINESS";
  name: string;
  description: string;
}> = [
  {
    id: "FREE",
    name: "Free",
    description: "Essential transactional testing and initial setup.",
  },
  {
    id: "STARTER",
    name: "Starter",
    description: "Growing lists, scheduled campaigns, and automated flows.",
  },
  {
    id: "PRO",
    name: "Pro",
    description: "High-volume sending, custom MAIL FROM, and advanced teams.",
  },
  {
    id: "BUSINESS",
    name: "Business",
    description: "Enterprise throughput, dedicated governance, and scale.",
  },
];

function computeUsagePct(used: number, limit: number): number {
  if (!limit || limit <= 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * Client interface for workspace subscription management and monthly email quota tracking.
 */
export function BillingClient({
  billing,
  quota,
}: {
  billing: BillingInfo | null;
  quota: UsageQuotaInfo | null;
}) {
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null);
  const [portalLoading, setPortalLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const currentPlan = billing?.plan ?? "FREE";
  const txUsed = quota?.emailsUsed ?? 0;
  const txLimit = quota?.emailLimit ?? 0;
  const campUsed = quota?.campaignEmailsUsed ?? 0;
  const campLimit = quota?.campaignEmailLimit ?? 0;

  const handleUpgrade = async (plan: string) => {
    setError(null);
    setLoadingPlan(plan);
    try {
      const res = await createCheckoutSession(plan);
      if (!res.success || !res.url) {
        setError(res.error || "Unable to start Stripe Checkout.");
        return;
      }
      window.location.href = res.url;
    } finally {
      setLoadingPlan(null);
    }
  };

  const handlePortal = async () => {
    setError(null);
    setPortalLoading(true);
    try {
      const res = await createPortalSession();
      if (!res.success || !res.url) {
        setError(res.error || "Unable to open Stripe billing portal.");
        return;
      }
      window.location.href = res.url;
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-destructive/25 bg-destructive-subtle px-4 py-3 text-sm text-destructive-text">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Current Plan
                </CardTitle>
                <CardDescription>
                  Active workspace subscription and billing status
                </CardDescription>
              </div>
              <Badge variant="default" className="text-sm">
                {currentPlan}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <div>
              Status:{" "}
              <span className="font-medium text-foreground">
                {billing?.subscriptionStatus || (currentPlan === "FREE" ? "FREE_TIER" : "ACTIVE")}
              </span>
            </div>
            {billing?.currentPeriodEnd && (
              <div>
                {billing.cancelAtPeriodEnd ? "Cancels on: " : "Renews on: "}
                <span className="font-medium text-foreground">
                  {new Date(billing.currentPeriodEnd).toLocaleDateString()}
                </span>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              variant="outline"
              onClick={handlePortal}
              disabled={portalLoading || !billing?.stripeCustomerId}
            >
              {portalLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="mr-2 h-4 w-4" />
              )}
              Manage Billing Portal
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Email Quota</CardTitle>
            <CardDescription>
              {quota?.periodStart && quota?.periodEnd
                ? `Billing cycle: ${new Date(quota.periodStart).toLocaleDateString()} – ${new Date(quota.periodEnd).toLocaleDateString()}`
                : "Current billing period usage"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Transactional Emails</span>
                <span className="font-medium tabular-nums">
                  {txUsed.toLocaleString()} / {txLimit.toLocaleString()}
                </span>
              </div>
              <Progress value={computeUsagePct(txUsed, txLimit)} />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Campaign Emails</span>
                <span className="font-medium tabular-nums">
                  {campUsed.toLocaleString()} / {campLimit.toLocaleString()}
                </span>
              </div>
              <Progress value={computeUsagePct(campUsed, campLimit)} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          return (
            <Card
              key={plan.id}
              className={isCurrent ? "border-primary shadow-sm" : undefined}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  {isCurrent && <Badge variant="secondary">Current</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                {plan.id === "FREE" ? (
                  <Button variant="outline" className="w-full" disabled>
                    {isCurrent ? "Active Plan" : "Default Tier"}
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={isCurrent ? "outline" : "default"}
                    disabled={isCurrent || loadingPlan !== null}
                    onClick={() => handleUpgrade(plan.id)}
                  >
                    {loadingPlan === plan.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-4 w-4" />
                    )}
                    {isCurrent ? "Current Plan" : `Upgrade to ${plan.name}`}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
