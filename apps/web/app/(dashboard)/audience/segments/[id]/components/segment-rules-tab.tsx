'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@repo/ui/components/card';
import { Button } from '@repo/ui/components/button';
import { Pencil, Filter, Sparkles } from 'lucide-react';
import { Badge } from '@repo/ui/components/badge';
import { RuleBuilder } from '../../components/rule-builder';
import { SegmentDialog } from '../../components/segment-dialog';
import { getSegmentFilterOptions } from '../../../../../../lib/actions/segments';
import type { Segment, FilterOptionsResponse } from '../../types';

export function SegmentRulesTab({ segment }: { segment: Segment }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse>({
    lists: [],
    tags: [],
  });

  useEffect(() => {
    getSegmentFilterOptions().then(res => {
      if (res.success && res.data) {
        setFilterOptions(res.data);
      }
    });
  }, []);

  const conditionCount = segment.rules?.conditions?.length || 0;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg font-semibold">
              Segmentation Logic & Criteria
            </CardTitle>
            <Badge variant="outline" className="text-sm">
              {conditionCount} {conditionCount === 1 ? 'Rule' : 'Rules'} (
              {segment.rules?.matchType || 'AND'})
            </Badge>
          </div>
          <CardDescription className="text-sm">
            Contacts are automatically evaluated against these rules in
            real-time.
          </CardDescription>
        </div>

        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 text-sm h-8"
          onClick={() => setDialogOpen(true)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit Rules
        </Button>
      </CardHeader>

      <CardContent className="pt-5 flex flex-col gap-6">
        <RuleBuilder
          rules={segment.rules}
          onChange={() => {}}
          filterOptions={filterOptions}
          readOnly={true}
        />

        <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-md border text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          <span>
            This audience automatically recalculates as contact attributes, list
            memberships, or tags change across your account.
          </span>
        </div>
      </CardContent>

      <SegmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        segment={segment}
      />
    </Card>
  );
}
