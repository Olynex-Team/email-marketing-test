import React from "react";
import { serverFetch } from "../../../lib/api/server";
import { FeaturedPresetsStrip } from "../../../components/templates";
import { TemplatesTable } from "./components/templates-table";
import type { TemplatesResponse } from "./types";

export const metadata = {
  title: "Templates | Olynex",
  description: "Create and manage reusable email templates for your campaigns.",
};

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolved = await searchParams;
  const page = Number(resolved.page) || 1;
  const search = (resolved.search as string) || "";
  const status = (resolved.status as string) || "";
  const type = (resolved.type as string) || "";

  let templatesRes: TemplatesResponse = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const query = new URLSearchParams();
    query.set("page", String(page));
    query.set("limit", "10");
    query.set("includeContent", "true");
    if (search) query.set("search", search);
    if (status) query.set("status", status);
    if (type) query.set("type", type);

    templatesRes = await serverFetch<TemplatesResponse>(
      `/templates?${query.toString()}`,
      { cache: "no-store" },
    );
  } catch {
    // Silently fall back to empty state
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
        <p className="text-muted-foreground text-base">
          Design and store reusable email templates to use across your
          campaigns.
        </p>
      </div>

      <FeaturedPresetsStrip />

      <TemplatesTable
        initialData={templatesRes}
        initialSearch={search}
        initialStatus={status}
        initialType={type}
      />
    </div>
  );
}
