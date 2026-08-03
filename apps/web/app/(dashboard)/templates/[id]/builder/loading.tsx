import React from 'react';
import { Skeleton } from '@repo/ui/components/skeleton';

export default function EmailBuilderLoading() {
  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] min-h-[720px] w-full bg-background border rounded-xl shadow-xs overflow-hidden">
      {/* Header bar skeleton */}
      <div className="h-14 border-b bg-card px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-7 rounded-md" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-44 rounded-lg" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      {/* 3-column layout skeleton */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <div className="w-64 border-r bg-card p-4 space-y-3 shrink-0">
          <Skeleton className="h-4 w-32 mb-4" />
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>

        {/* Canvas */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-900/60 p-6 flex flex-col items-center gap-4">
          <Skeleton className="h-32 w-full max-w-[620px] rounded-lg" />
          <Skeleton className="h-20 w-full max-w-[620px] rounded-lg" />
          <Skeleton className="h-28 w-full max-w-[620px] rounded-lg" />
          <Skeleton className="h-16 w-full max-w-[620px] rounded-lg" />
        </div>

        {/* Right sidebar */}
        <div className="w-80 border-l bg-card p-4 space-y-4 shrink-0">
          <Skeleton className="h-4 w-36 mb-4" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
    </div>
  );
}
