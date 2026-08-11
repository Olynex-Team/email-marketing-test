import React from "react";
import { serverFetch } from "../../../lib/api/server";
import { LandingPagesTable } from "./components/landing-pages-table";
import type { LandingPagesResponse } from "./types";

export const metadata = {
  title: "Landing Pages | Olynex",
  description:
    "Create and publish landing pages to capture leads and showcase offers.",
};

export default async function LandingPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = (resolvedSearchParams.search as string) || "";
  const status = (resolvedSearchParams.status as string) || "";

  let pagesRes: LandingPagesResponse = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const query = new URLSearchParams();
    query.set("page", page.toString());
    query.set("limit", "10");
    if (search) query.set("search", search);
    if (status) query.set("status", status);

    pagesRes = await serverFetch<LandingPagesResponse>(
      `/landing-pages?${query.toString()}`,
      {
        cache: "no-store",
      },
    );
  } catch {
    pagesRes = {
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
    };
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Landing Pages</h1>
        <p className="text-muted-foreground text-base">
          Create high-converting landing pages to capture leads and showcase
          your offers.
        </p>
      </div>

      <LandingPagesTable
        initialData={pagesRes}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
