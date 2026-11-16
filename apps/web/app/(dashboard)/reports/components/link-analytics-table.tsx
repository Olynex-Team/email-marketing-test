import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardAction,
  CardContent,
} from "@repo/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { ExternalLink, MousePointerClick } from "lucide-react";
import type { LinkAnalyticsResponse } from "@repo/validation";
import { EmptyState } from "../../../../components/ui/EmptyState";

interface LinkAnalyticsTableProps {
  data: LinkAnalyticsResponse | null;
  title?: string;
}

export function LinkAnalyticsTable({
  data,
  title = "Link Click Analytics",
}: LinkAnalyticsTableProps) {
  if (!data || data.items.length === 0) {
    return (
      <Card>
        <CardHeader className="border-b">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            compact
            icon={MousePointerClick}
            title="No link clicks recorded"
            description="Tracked URLs in your email body will display click volume and unique rates here once engagement begins."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>{title}</CardTitle>
        <CardAction>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground tabular-nums">
            <div className="flex items-center gap-1.5 font-medium">
              <MousePointerClick className="h-4 w-4 text-primary" />
              <span>
                Total Clicks:{" "}
                <strong className="text-foreground">
                  {data.totalClicks.toLocaleString()}
                </strong>
              </span>
            </div>
            <span>
              Unique Clicks:{" "}
              <strong className="text-foreground">
                {data.uniqueClicks.toLocaleString()}
              </strong>
            </span>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[50%]">Target URL</TableHead>
                <TableHead className="text-right">Total Clicks</TableHead>
                <TableHead className="text-right">Unique Clicks</TableHead>
                <TableHead className="text-right">Click Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item, idx) => (
                <TableRow key={item.url || idx}>
                  <TableCell className="max-w-md truncate font-mono text-sm">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-foreground tabular-nums">
                    {item.totalClicks.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {item.uniqueClicks.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-medium text-success-text tabular-nums">
                    {item.clickThroughRate}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
