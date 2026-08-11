import React from "react";
import { notFound } from "next/navigation";
import { serverFetch } from "../../../../../lib/api/server";
import { CampaignEmailBuilder } from "./components/campaign-email-builder";
import type { CampaignContentData } from "../../types";

export default async function CampaignBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let contentData: CampaignContentData | null = null;

  try {
    contentData = await serverFetch<CampaignContentData>(
      `/campaigns/${id}/content`,
      {
        cache: "no-store",
      },
    );
  } catch {
    notFound();
  }

  if (!contentData) notFound();

  return (
    <div className="w-full flex flex-col">
      <CampaignEmailBuilder
        campaignId={contentData.campaignId}
        campaignName={contentData.campaignName}
        campaignStatus={contentData.status}
        initialContent={contentData.content}
      />
    </div>
  );
}
