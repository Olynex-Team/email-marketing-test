import * as React from "react";
import { Badge } from "@repo/ui/components/badge";
import { cn } from "@repo/ui/lib/utils";

type BadgeVariant = NonNullable<React.ComponentProps<typeof Badge>["variant"]>;

const STATUS_VARIANT_MAP: Record<string, BadgeVariant> = {
  DELIVERED: "success",
  SENT: "success",
  VERIFIED: "success",
  CONNECTED: "success",
  ACTIVE: "success",
  PUBLISHED: "success",
  SUBSCRIBED: "success",
  OPENED: "info",
  CLICKED: "info",
  COMPLETED: "success",
  SUCCESS: "success",
  PASSED: "success",
  PASS: "success",
  QUEUED: "info",
  SENDING: "info",
  SCHEDULED: "info",
  PROCESSING: "info",
  IN_PROGRESS: "info",
  RUNNING: "info",
  PENDING: "warning",
  PENDING_VERIFICATION: "warning",
  PAUSED: "warning",
  DRAFT: "neutral",
  INACTIVE: "neutral",
  ARCHIVED: "neutral",
  BOUNCED: "destructive",
  HARD_BOUNCE: "destructive",
  SOFT_BOUNCE: "warning",
  FAILED: "destructive",
  REJECTED: "destructive",
  COMPLAINED: "destructive",
  SPAM: "destructive",
  SUPPRESSED: "destructive",
  UNSUBSCRIBED: "neutral",
  ERROR: "destructive",
  MISSING: "destructive",
  REVOKED: "destructive",
};

const DOT_CLASS_MAP: Record<BadgeVariant, string> = {
  default: "bg-primary-foreground",
  secondary: "bg-secondary-foreground/60",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  neutral: "bg-muted-foreground/70",
  destructive: "bg-destructive",
  outline: "bg-foreground/60",
  ghost: "bg-muted-foreground/60",
  link: "bg-primary",
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  showDot?: boolean;
  variantOverride?: BadgeVariant;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  showDot = true,
  variantOverride,
  className,
}: StatusBadgeProps) {
  const normalized = (status || "UNKNOWN").toUpperCase().replace(/[\s-]+/g, "_");
  const variant = variantOverride || STATUS_VARIANT_MAP[normalized] || "neutral";
  const displayLabel =
    label ||
    (status || "Unknown")
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <Badge variant={variant} className={cn("gap-1.5", className)}>
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full shrink-0", DOT_CLASS_MAP[variant])}
        />
      )}
      <span>{displayLabel}</span>
    </Badge>
  );
}
