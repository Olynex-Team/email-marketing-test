"use client";

import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import type { TimeSeriesPoint } from "@repo/validation";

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
      <Card className="border-border/60 bg-card/50">
        <CardHeader>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardHeader>
        <CardContent className="flex h-64 items-center justify-center text-base text-muted-foreground">
          No delivery activity recorded for the selected timeframe.
        </CardContent>
      </Card>
    );
  }

  // Find max value across metrics to normalize heights
  const maxValue = Math.max(
    ...data.map((d) =>
      Math.max(d.deliveries, d.opens, d.clicks, d.failures, d.bounces, 1),
    ),
    5,
  );

  return (
    <Card className="border-border/60 bg-card/50 shadow-sm backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            <span>Delivered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            <span>Opened</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            <span>Clicked</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            <span>Failed / Bounced</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {/* Hover details badge */}
        <div className="mb-3 h-6">
          {hoveredIndex !== null && data[hoveredIndex] ? (
            <div className="flex items-center gap-4 text-sm font-medium">
              <span className="font-semibold text-foreground">
                {data[hoveredIndex]!.date}:
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {data[hoveredIndex]!.deliveries} Delivered
              </span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {data[hoveredIndex]!.opens} Opened
              </span>
              <span className="text-sky-600 dark:text-sky-400">
                {data[hoveredIndex]!.clicks} Clicked
              </span>
              <span className="text-rose-600 dark:text-rose-400">
                {data[hoveredIndex]!.failures + data[hoveredIndex]!.bounces}{" "}
                Failed
              </span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">
              Hover over a date column to view precise metrics.
            </span>
          )}
        </div>

        {/* Bar Chart Visualization */}
        <div className="flex h-56 items-end gap-2 border-b border-border/60 pb-2 pt-6">
          {data.map((point, index) => {
            const deliveredHeight = `${Math.min(100, Math.max(6, (point.deliveries / maxValue) * 100))}%`;
            const opensHeight = `${Math.min(100, Math.max(4, (point.opens / maxValue) * 100))}%`;
            const clicksHeight = `${Math.min(100, Math.max(3, (point.clicks / maxValue) * 100))}%`;
            const failuresHeight = `${Math.min(100, Math.max(3, ((point.failures + point.bounces) / maxValue) * 100))}%`;

            const isHovered = hoveredIndex === index;

            return (
              <div
                key={point.date || index}
                className="group relative flex flex-1 flex-col items-center justify-end h-full cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <div
                  className={`flex w-full max-w-[36px] items-end justify-center gap-0.5 rounded-t-sm p-0.5 transition-all duration-150 ${
                    isHovered
                      ? "bg-muted/60 ring-2 ring-primary/30"
                      : "hover:bg-muted/30"
                  }`}
                  style={{ height: "100%" }}
                >
                  {/* Delivered Bar */}
                  {point.deliveries > 0 && (
                    <div
                      className="w-2 rounded-t-sm bg-emerald-500 transition-all duration-300 group-hover:brightness-110"
                      style={{ height: deliveredHeight }}
                    />
                  )}
                  {/* Opens Bar */}
                  {point.opens > 0 && (
                    <div
                      className="w-2 rounded-t-sm bg-indigo-500 transition-all duration-300 group-hover:brightness-110"
                      style={{ height: opensHeight }}
                    />
                  )}
                  {/* Clicks Bar */}
                  {point.clicks > 0 && (
                    <div
                      className="w-2 rounded-t-sm bg-sky-500 transition-all duration-300 group-hover:brightness-110"
                      style={{ height: clicksHeight }}
                    />
                  )}
                  {/* Failures Bar */}
                  {point.failures + point.bounces > 0 && (
                    <div
                      className="w-2 rounded-t-sm bg-rose-500 transition-all duration-300 group-hover:brightness-110"
                      style={{ height: failuresHeight }}
                    />
                  )}
                </div>

                {/* Date label */}
                <span className="mt-2 text-[10px] text-muted-foreground truncate max-w-[50px]">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
