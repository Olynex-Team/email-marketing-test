import React from "react";
import { SegmentsTable } from "../../../../components/pages/audience/segments/segments-table";
import { serverFetch } from "../../../../lib/api/server";
import type { SegmentsResponseT } from "../../../../types/segments";

export const metadata = {
  title: "Segments | Olynex",
  description:
    "Manage dynamic audiences and automated contact filtering rules.",
};

export default async function SegmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = (resolvedSearchParams.search as string) || "";
  const status = (resolvedSearchParams.status as string) || "";

  let segmentsRes: SegmentsResponseT = {
    data: [],
    meta: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    },
  };

  try {
    const query = new URLSearchParams();
    query.set("page", page.toString());
    query.set("limit", "10");
    if (search) query.set("search", search);
    if (status && status !== "ALL") query.set("status", status);

    segmentsRes = await serverFetch<SegmentsResponseT>(
      `/segments?${query.toString()}`,
      {
        cache: "no-store",
      },
    );
  } catch {
    segmentsRes = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    };
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Segments</h1>
        <p className="text-muted-foreground text-base">
          Create dynamic audiences based on contact attributes, list
          memberships, and tags.
        </p>
      </div>

      {/* Segments Data Table */}
      <SegmentsTable
        segments={segmentsRes.data || []}
        meta={
          segmentsRes.meta || {
            total: 0,
            page: 1,
            limit: 10,
            totalPages: 1,
          }
        }
      />
    </div>
  );
}
