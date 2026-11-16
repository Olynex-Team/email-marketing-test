import React from "react";
import { LucideIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import Link from "next/link";
import { cn } from "@repo/ui/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  actionHref?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionText,
  actionHref,
  onAction,
  actionIcon,
  secondaryAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-8 px-4" : "py-14 px-6",
        className,
      )}
    >
      <div
        className={cn(
          "mb-3.5 flex items-center justify-center rounded-xl border border-border bg-muted/60 text-muted-foreground shadow-xs",
          compact ? "h-10 w-10" : "h-12 w-12",
        )}
      >
        <Icon className={compact ? "h-5 w-5" : "h-6 w-6"} />
      </div>
      <h3 className="mb-1.5 text-base font-semibold text-foreground sm:text-lg">
        {title}
      </h3>
      <p className="mb-5 max-w-md text-sm text-muted-foreground leading-relaxed sm:text-[15px]">
        {description}
      </p>
      {(actionText || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {actionText && actionHref && (
            <Button asChild size={compact ? "sm" : "default"}>
              <Link href={actionHref}>
                {actionIcon}
                {actionText}
              </Link>
            </Button>
          )}
          {actionText && !actionHref && onAction && (
            <Button size={compact ? "sm" : "default"} onClick={onAction}>
              {actionIcon}
              {actionText}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
