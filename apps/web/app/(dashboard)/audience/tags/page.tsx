import React from "react";
import { serverFetch } from "../../../../lib/api/server";
import type { TagsResponseT } from "../../../../types/tags";
import { TagsTable } from "../../../../components/pages/audience/tags/tags-table";

export const metadata = {
  title: "Tags | Olynex",
};

export default async function TagsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = (resolvedParams.search as string) || "";
  const status = (resolvedParams.status as string) || "";

  const queryParams = new URLSearchParams({
    page: String(page),
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
  });

  const res = await serverFetch<TagsResponseT>(
    `/tags?${queryParams.toString()}`,
    {
      cache: "no-store",
    },
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Tags</h1>
        <p className="text-muted-foreground">
          Categorize and label contacts across your audience for targeted
          segmenting and automation.
        </p>
      </div>

      <TagsTable
        tags={res.data || []}
        meta={res.meta || { total: 0, page: 1, limit: 10, totalPages: 1 }}
      />
    </div>
  );
}
