'use client';

import React, { useId, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BarChart3, Loader2, TrendingUp } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@repo/ui/components/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import type {
  DashboardOverviewResponse,
  TimeSeriesPoint,
} from '@repo/validation';
import { getReportsDashboard } from '../../../lib/actions/reports';

type RangeOption = '7d' | '30d' | '90d';
type SeriesFocus = 'all' | 'deliveries' | 'opens' | 'clicks';

const RANGE_DAYS: Record<RangeOption, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const RANGE_LABELS: Record<RangeOption, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

const activityChartConfig = {
  deliveries: {
    label: 'Delivered',
    color: 'var(--chart-2)',
  },
  opens: {
    label: 'Opened',
    color: 'var(--chart-1)',
  },
  clicks: {
    label: 'Clicked',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

const funnelChartConfig = {
  count: {
    label: 'Emails',
  },
  delivered: {
    label: 'Delivered',
    color: 'var(--chart-2)',
  },
  opened: {
    label: 'Opened',
    color: 'var(--chart-1)',
  },
  clicked: {
    label: 'Clicked',
    color: 'var(--chart-3)',
  },
  issues: {
    label: 'Bounced / Failed',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig;

function buildContinuousSeries(
  rawPoints: TimeSeriesPoint[],
  days: number,
): TimeSeriesPoint[] {
  const byDate = new Map<string, TimeSeriesPoint>();
  for (const point of rawPoints) {
    if (point.date) {
      byDate.set(point.date, point);
    }
  }

  const today = new Date();
  const filled: TimeSeriesPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate() - offset,
      ),
    );
    const key = d.toISOString().slice(0, 10);
    filled.push(
      byDate.get(key) ?? {
        date: key,
        deliveries: 0,
        failures: 0,
        opens: 0,
        clicks: 0,
        bounces: 0,
      },
    );
  }

  return filled;
}

function formatShortAxisDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

interface DashboardChartsProps {
  initialOverview: DashboardOverviewResponse | null;
}

export function DashboardCharts({ initialOverview }: DashboardChartsProps) {
  const rawGradientPrefix = useId().replace(/:/g, '');
  const [range, setRange] = useState<RangeOption>('30d');
  const [focus, setFocus] = useState<SeriesFocus>('all');
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(
    initialOverview,
  );
  const [isPending, startTransition] = useTransition();

  const handleRangeChange = (nextVal: string) => {
    const nextRange = (nextVal as RangeOption) || '30d';
    setRange(nextRange);
    startTransition(async () => {
      const res = await getReportsDashboard({ dateRange: nextRange });
      if (res.success && res.data) {
        setOverview(res.data);
      }
    });
  };

  const chartSeries = useMemo(() => {
    const raw = overview?.timeseries ?? [];
    return buildContinuousSeries(raw, RANGE_DAYS[range]);
  }, [overview?.timeseries, range]);

  const seriesTotals = useMemo(() => {
    return chartSeries.reduce(
      (acc, pt) => {
        acc.deliveries += pt.deliveries;
        acc.opens += pt.opens;
        acc.clicks += pt.clicks;
        return acc;
      },
      { deliveries: 0, opens: 0, clicks: 0 },
    );
  }, [chartSeries]);

  const hasActivity =
    seriesTotals.deliveries + seriesTotals.opens + seriesTotals.clicks > 0;

  const metrics = overview?.metrics;
  const issueCount = (metrics?.bouncedCount ?? 0) + (metrics?.failedCount ?? 0);

  const funnelData = useMemo(
    () => [
      {
        stageKey: 'delivered',
        stage: 'Delivered',
        count: metrics?.deliveredCount ?? 0,
        rate: metrics?.deliveryRate ?? 0,
        fill: 'var(--color-delivered)',
      },
      {
        stageKey: 'opened',
        stage: 'Opened',
        count: metrics?.openedCount ?? 0,
        rate: metrics?.openRate ?? 0,
        fill: 'var(--color-opened)',
      },
      {
        stageKey: 'clicked',
        stage: 'Clicked',
        count: metrics?.clickedCount ?? 0,
        rate: metrics?.clickRate ?? 0,
        fill: 'var(--color-clicked)',
      },
      {
        stageKey: 'issues',
        stage: 'Bounced',
        count: issueCount,
        rate: metrics?.bounceRate ?? 0,
        fill: 'var(--color-issues)',
      },
    ],
    [metrics, issueCount],
  );

  const hasFunnelData =
    (metrics?.deliveredCount ?? 0) +
      (metrics?.openedCount ?? 0) +
      (metrics?.clickedCount ?? 0) +
      issueCount >
    0;

  const seriesTabs: Array<{
    key: 'deliveries' | 'opens' | 'clicks';
    label: string;
    total: number;
    dotClass: string;
  }> = [
    {
      key: 'deliveries',
      label: 'Delivered',
      total: seriesTotals.deliveries,
      dotClass: 'bg-chart-2',
    },
    {
      key: 'opens',
      label: 'Opened',
      total: seriesTotals.opens,
      dotClass: 'bg-chart-1',
    },
    {
      key: 'clicks',
      label: 'Clicked',
      total: seriesTotals.clicks,
      dotClass: 'bg-chart-3',
    },
  ];

  const showDeliveries = focus === 'all' || focus === 'deliveries';
  const showOpens = focus === 'all' || focus === 'opens';
  const showClicks = focus === 'all' || focus === 'clicks';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Primary Interactive Delivery & Engagement Area Chart */}
      <Card className="lg:col-span-8 flex flex-col">
        <CardHeader className="border-b gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle>Delivery &amp; Engagement Trends</CardTitle>
              {isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              )}
            </div>
            <CardDescription>
              Daily campaign delivery, open, and click volume (
              {RANGE_LABELS[range]})
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-border bg-muted/35 p-0.5">
              <button
                type="button"
                onClick={() => setFocus('all')}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                  focus === 'all'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                All
              </button>
              {seriesTabs.map(tab => {
                const active = focus === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFocus(active ? 'all' : tab.key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors tabular-nums',
                      active
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn('h-2.5 w-2.5 rounded-full', tab.dotClass)}
                    />
                    <span>{tab.label}</span>
                    <span className="text-muted-foreground font-normal hidden sm:inline">
                      {tab.total.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>

            <Select value={range} onValueChange={handleRangeChange}>
              <SelectTrigger
                size="sm"
                className="w-36 bg-card"
                aria-label="Select date range"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="flex-1 pt-2">
          {!hasActivity ? (
            <div className="flex h-68 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-base font-medium text-foreground">
                No delivery activity in {RANGE_LABELS[range].toLowerCase()}
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground leading-relaxed">
                Once campaigns deliver or subscribers open and click links,
                daily trends will chart here automatically.
              </p>
              <Button variant="outline" size="sm" asChild className="mt-4">
                <Link href="/campaigns?action=new">Create campaign</Link>
              </Button>
            </div>
          ) : (
            <ChartContainer
              config={activityChartConfig}
              className="aspect-auto h-68 w-full"
            >
              <AreaChart
                data={chartSeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id={`${rawGradientPrefix}-deliveries`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-deliveries)"
                      stopOpacity={0.32}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-deliveries)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient
                    id={`${rawGradientPrefix}-opens`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-opens)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-opens)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient
                    id={`${rawGradientPrefix}-clicks`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-clicks)"
                      stopOpacity={0.26}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-clicks)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={28}
                  tickFormatter={formatShortAxisDate}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  allowDecimals={false}
                  width={42}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      labelFormatter={value =>
                        formatShortAxisDate(String(value ?? ''))
                      }
                    />
                  }
                />
                {showDeliveries && (
                  <Area
                    dataKey="deliveries"
                    type="monotone"
                    fill={`url(#${rawGradientPrefix}-deliveries)`}
                    stroke="var(--color-deliveries)"
                    strokeWidth={2}
                  />
                )}
                {showOpens && (
                  <Area
                    dataKey="opens"
                    type="monotone"
                    fill={`url(#${rawGradientPrefix}-opens)`}
                    stroke="var(--color-opens)"
                    strokeWidth={2}
                  />
                )}
                {showClicks && (
                  <Area
                    dataKey="clicks"
                    type="monotone"
                    fill={`url(#${rawGradientPrefix}-clicks)`}
                    stroke="var(--color-clicks)"
                    strokeWidth={2}
                  />
                )}
                <ChartLegend content={<ChartLegendContent />} />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Companion Campaign Engagement Funnel Bar Chart */}
      <Card className="lg:col-span-4 flex flex-col">
        <CardHeader className="border-b">
          <CardTitle>Engagement Funnel</CardTitle>
          <CardDescription>
            Campaign delivery conversion ({RANGE_LABELS[range]})
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-1 pt-2">
          {!hasFunnelData ? (
            <div className="flex h-58 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                <BarChart3 className="h-5 w-5" />
              </div>
              <p className="text-base font-medium text-foreground">
                No funnel metrics yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Delivery, open, click, and bounce milestones will appear after
                your first broadcast.
              </p>
            </div>
          ) : (
            <ChartContainer
              config={funnelChartConfig}
              className="aspect-auto h-58 w-full"
            >
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <YAxis
                  dataKey="stage"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={78}
                />
                <XAxis type="number" hide />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideLabel
                      formatter={(value, _name, item) => {
                        const row = item.payload as
                          | { stage?: string; rate?: number }
                          | undefined;
                        return (
                          <div className="flex items-center justify-between gap-4 text-sm">
                            <span className="text-muted-foreground">
                              {row?.stage ?? 'Count'}
                            </span>
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {Number(value).toLocaleString()} (
                              {(row?.rate ?? 0).toFixed(1)}%)
                            </span>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Bar dataKey="count" radius={6} barSize={24}>
                  {funnelData.map(entry => (
                    <Cell key={entry.stageKey} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>

        <CardFooter className="border-t pt-4 flex items-center justify-between gap-2 text-sm">
          <div className="text-muted-foreground tabular-nums">
            {metrics ? (
              <>
                <span className="font-medium text-foreground">
                  {metrics.openRate}%
                </span>{' '}
                open ·{' '}
                <span className="font-medium text-foreground">
                  {metrics.clickRate}%
                </span>{' '}
                click
              </>
            ) : (
              'Rates across completed sends'
            )}
          </div>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Reports
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
