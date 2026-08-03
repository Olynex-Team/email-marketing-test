import React from 'react';
import { Skeleton } from '@repo/ui/components/skeleton';

export default function TemplateDetailLoading() {
  return (
    <div className="flex flex-col gap-6 w-full animate-pulse">
      {/* Back link and actions skeleton */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>

      {/* Header Info Card skeleton */}
      <div className="rounded-lg border bg-card p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
      </div>

      {/* Editor & Preview Workspace skeleton */}
      <div className="rounded-lg border bg-card p-6 flex flex-col gap-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-[450px] w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}
