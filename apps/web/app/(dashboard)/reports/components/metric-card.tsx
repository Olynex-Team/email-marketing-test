import React from "react";
import { Card, CardContent } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { LucideIcon } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  colorClass?: string;
  badge?: {
    text: string;
    variant?: "default" | "success" | "warning" | "destructive" | "info";
  };
}

const BADGE_VARIANT_MAP = {
  default: "neutral",
  success: "success",
  warning: "warning",
  destructive: "destructive",
  info: "info",
} as const;

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  colorClass = "text-primary bg-primary/10 border-primary/15",
  badge,
}: MetricCardProps) {
  return (
    <Card size="sm" className="transition-shadow hover:shadow-sm">
      <CardContent className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {title}
          </span>
          <div
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
              colorClass,
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </div>
          {badge && (
            <Badge variant={BADGE_VARIANT_MAP[badge.variant || "default"]}>
              {badge.text}
            </Badge>
          )}
        </div>

        {subtitle && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
