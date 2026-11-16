"use client";

import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@repo/ui/components/card";
import type { TimeSeriesPoint } from "@repo/validation";
import { cn } from "@repo/ui/lib/utils";

interface DeliveryChartProps {
  data: TimeSeriesPoint[];
  title?: string;
  description?: string;
}

export function DeliveryChart({
  data,
  title = "Delivery & Engagement Activity",
  description = "Daily breakdown of email delivery and engagement milestones",
}: DeliveryChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex h-60 items-center justify-center text-sm text-muted-foreground">
          No delivery activity recorded for the selected timeframe.
        </CardContent>
      </Card>
    );
  }

  const maxValue = Math.max(
    ...data.map((d) =>
      Math.max(d.deliveries, d.opens, d.clicks, d.failures, d.bounces, 1),
    ),
    5,
  );

  return (
    <Card>
      <CardHeader className="border-b flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-xs bg-chart-2" />
            <span>Delivered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-xs bg-chart-1" />
            <span>Opened</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-xs bg-chart-3" />
            <span>Clicked</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-xs bg-chart-5" />
            <span>Failed / Bounced</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-1">
        <div className="mb-3 min-h-6 flex flex-wrap items-center">
          {hoveredIndex !== null && data[hoveredIndex] ? (
            <div className="flex flex-wrap items-center gap-4 text-sm font-medium tabular-nums">
              <span className="font-semibold text-foreground">
                {data[hoveredIndex]!.date}
              </span>
              <span className="text-success-text">
                {data[hoveredIndex]!.deliveries.toLocaleString()} Delivered
              </span>
              <span className="text-primary">
                {data[hoveredIndex]!.opens.toLocaleString()} Opened
              </span>
              <span className="text-info-text">
                {data[hoveredIndex]!.clicks.toLocaleString()} Clicked
              </span>
              <span className="text-destructive-text">
                {(
                  data[hoveredIndex]!.failures + data[hoveredIndex]!.bounces
                ).toLocaleString()}{" "}
                Failed
              </span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">
              Hover over a column to inspect daily metrics.
            </span>
          )}
        </div>

        <div className="overflow-x-auto pb-1">
          <div
            className="flex h-56 items-end gap-2 border-b border-border pb-2 pt-4"
            style={{ minWidth: `${Math.max(480, data.length * 36)}px` }}
          >
            {data.map((point, index) => {
              const deliveredHeight = `${Math.min(100, Math.max(6, (point.deliveries / maxValue) * 100))}%`;
              const opensHeight = `${Math.min(100, Math.max(4, (point.opens / maxValue) * 100))}%`;
              const clicksHeight = `${Math.min(100, Math.max(3, (point.clicks / maxValue) * 100))}%`;
              const failuresHeight = `${Math.min(100, Math.max(3, ((point.failures + point.bounces) / maxValue) * 100))}%`;
              const isHovered = hoveredIndex === index;

              return (
                <div
                  key={point.date || index}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div
                    className={cn(
                      "flex w-full max-w-[36px] items-end justify-center gap-0.5 rounded-t-sm p-0.5 transition-all duration-150",
                      isHovered
                        ? "bg-muted ring-1 ring-primary/30"
                        : "hover:bg-muted/50",
                    )}
                    style={{ height: "100%" }}
                  >
                    {point.deliveries > 0 && (
                      <div
                        className="w-2 rounded-t-xs bg-chart-2 transition-all duration-300 group-hover:brightness-110"
                        style={{ height: deliveredHeight }}
                      />
                    )}
                    {point.opens > 0 && (
                      <div
                        className="w-2 rounded-t-xs bg-chart-1 transition-all duration-300 group-hover:brightness-110"
                        style={{ height: opensHeight }}
                      />
                    )}
                    {point.clicks > 0 && (
                      <div
                        className="w-2 rounded-t-xs bg-chart-3 transition-all duration-300 group-hover:brightness-110"
                        style={{ height: clicksHeight }}
                      />
                    )}
                    {point.failures + point.bounces > 0 && (
                      <div
                        className="w-2 rounded-t-xs bg-chart-5 transition-all duration-300 group-hover:brightness-110"
                        style={{ height: failuresHeight }}
                      />
                    )}
                  </div>

                  <span className="mt-2 max-w-[52px] truncate font-mono text-xs text-muted-foreground tabular-nums">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
