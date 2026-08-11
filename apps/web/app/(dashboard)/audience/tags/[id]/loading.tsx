import React from "react";
import { Skeleton } from "@repo/ui/components/skeleton";
import { Card, CardHeader, CardContent } from "@repo/ui/components/card";

export default function TagDetailsLoading() {
  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl">
      <div>
        <Skeleton className="h-8 w-28" />
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-4 w-48 mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-20" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-6 border-t pt-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-48" />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b pb-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-20" />
        </div>

        <div className="flex justify-between items-center gap-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="rounded-md border p-4">
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
