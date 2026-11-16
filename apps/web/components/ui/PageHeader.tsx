import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/utils";

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  bordered?: boolean;
  className?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
  backHref,
  backLabel,
  bordered = false,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        bordered && "border-b border-border pb-5",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {backHref && (
          <Button
            variant="outline"
            size="icon-sm"
            asChild
            className="mt-0.5 shrink-0"
            aria-label={backLabel || "Go back"}
          >
            <Link href={backHref} title={backLabel || "Back"}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        )}
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-[26px]">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-[15px] text-muted-foreground leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
