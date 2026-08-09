import React from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@repo/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import { ExternalLink, MousePointerClick } from 'lucide-react';
import type { LinkAnalyticsResponse } from '@repo/validation';

interface LinkAnalyticsTableProps {
  data: LinkAnalyticsResponse | null;
  title?: string;
}

export function LinkAnalyticsTable({
  data,
  title = 'Link Click Analytics',
}: LinkAnalyticsTableProps) {
  if (!data || data.items.length === 0) {
    return (
      <Card className="border-border/60 bg-card/50">
        <CardHeader>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex h-32 items-center justify-center text-base text-muted-foreground">
          No link clicks have been recorded for this campaign yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60 bg-card/50 shadow-sm backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5 font-medium">
            <MousePointerClick className="h-3.5 w-3.5 text-primary" />
            <span>
              Total Clicks:{' '}
              <strong className="text-foreground">{data.totalClicks}</strong>
            </span>
          </div>
          <div>
            <span>
              Unique Clicks:{' '}
              <strong className="text-foreground">{data.uniqueClicks}</strong>
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="rounded-md border border-border/60 overflow-hidden">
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
                <TableRow
                  key={item.url || idx}
                  className="hover:bg-muted/40 transition-colors"
                >
                  <TableCell className="font-mono text-sm max-w-md truncate">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {item.totalClicks.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {item.uniqueClicks.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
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
