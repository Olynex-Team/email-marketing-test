import React from "react";
import { notFound } from "next/navigation";
import { serverFetch } from "../../../../../lib/api/server";
import { getSenderIdentities } from "../../../../../lib/actions/sender-identities";
import { CampaignWizard } from "./components/campaign-wizard";
import type { Campaign } from "../../types";

export const metadata = {
  title: "Campaign Wizard | Olynex",
  description: "Step-by-step email campaign configuration wizard.",
};

export default async function CampaignWizardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let campaign: Campaign | null = null;
  let senderIdentities = [] as NonNullable<
    Awaited<ReturnType<typeof getSenderIdentities>>["data"]
  >["items"];

  try {
    const [campaignRes, sendersRes] = await Promise.all([
      serverFetch<Campaign>(`/campaigns/${id}`, {
        cache: "no-store",
      }),
      getSenderIdentities({ limit: 100 }),
    ]);
    campaign = campaignRes;
    if (sendersRes.success && sendersRes.data?.items) {
      senderIdentities = sendersRes.data.items;
    }
  } catch {
    notFound();
  }

  if (!campaign) notFound();

  return (
    <CampaignWizard
      campaign={campaign}
      senderIdentities={senderIdentities}
    />
  );
}
