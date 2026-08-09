import React from 'react';
import { Card, CardContent } from '@repo/ui/components/card';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  colorClass?: string;
  badge?: {
    text: string;
    variant?: 'default' | 'success' | 'warning' | 'destructive' | 'info';
  };
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  colorClass = 'text-primary bg-primary/10',
  badge,
}: MetricCardProps) {
  const badgeColors = {
    default: 'bg-muted text-muted-foreground',
    success:
      'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    warning:
      'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
    destructive:
      'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
    info: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20',
  };

  return (
    <Card className="overflow-hidden border border-border/60 bg-card/60 backdrop-blur-sm transition-all duration-200 hover:border-border hover:shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {title}
          </span>
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg ${colorClass}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tracking-tight text-foreground">
            {value}
          </div>
          {badge && (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-sm font-medium ${
                badgeColors[badge.variant || 'default']
              }`}
            >
              {badge.text}
            </span>
          )}
        </div>

        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
