import React from "react";
import { serverFetch } from "../../../../lib/api/server";
import type { ListsResponseT } from "../../../../types/lists";
import { ListsTable } from "../../../../components/pages/audience/lists/lists-table";

export const metadata = {
  title: "Lists | Olynex",
};

export default async function ListsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = (resolvedParams.search as string) || "";

  const res = await serverFetch<ListsResponseT>(
    `/lists?page=${page}&search=${encodeURIComponent(search)}`,
    {
      cache: "no-store", // Always fetch fresh data
    },
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Lists</h1>
        <p className="text-muted-foreground">
          Organize contacts into reusable mailing lists for campaigns and
          automations.
        </p>
      </div>

      <ListsTable
        lists={res.data || []}
        meta={res.meta || { total: 0, page: 1, limit: 10, totalPages: 1 }}
      />
    </div>
  );
}
