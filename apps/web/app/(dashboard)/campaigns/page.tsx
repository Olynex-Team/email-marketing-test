import React from "react";
import { serverFetch } from "../../../lib/api/server";
import { CampaignsTable } from "../../../components/pages/campaigns/campaigns-table";
import type { CampaignsResponse } from "./types";

export const metadata = {
  title: "Campaigns | Olynex",
  description:
    "Create, schedule, and track email campaigns to engage your audience.",
};

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolved = await searchParams;
  const page = Number(resolved.page) || 1;
  const search = (resolved.search as string) || "";
  const status = (resolved.status as string) || "";

  let campaignsRes: CampaignsResponse = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const query = new URLSearchParams();
    query.set("page", String(page));
    query.set("limit", "10");
    if (search) query.set("search", search);
    if (status) query.set("status", status);

    campaignsRes = await serverFetch<CampaignsResponse>(
      `/campaigns?${query.toString()}`,
      { cache: "no-store" },
    );
  } catch {
    // Silently fall back to empty state
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
        <p className="text-muted-foreground text-base">
          Plan, organize, and manage email broadcast campaigns to reach your
          subscribers.
        </p>
      </div>

      <CampaignsTable
        initialData={campaignsRes}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
