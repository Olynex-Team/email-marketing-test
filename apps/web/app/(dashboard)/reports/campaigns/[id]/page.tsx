import React from "react";
import { notFound } from "next/navigation";
import {
  getCampaignReportDetail,
  getCampaignRecipientsActivity,
  getLinkAnalytics,
} from "../../../../../lib/actions/reports";
import { CampaignReportClient } from "./components/campaign-report-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await getCampaignReportDetail(id);
  if (!res.success || !res.data) {
    return {
      title: "Campaign Report | Olynex",
    };
  }
  return {
    title: `${res.data.campaign.name} Report | Olynex`,
    description: `Delivery analytics, open and click performance for campaign ${res.data.campaign.name}`,
  };
}

export default async function CampaignReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [reportResult, recipientsResult, linkResult] = await Promise.all([
    getCampaignReportDetail(id),
    getCampaignRecipientsActivity(id, { page: 1, limit: 10 }),
    getLinkAnalytics(id),
  ]);

  if (!reportResult.success || !reportResult.data) {
    notFound();
  }

  const defaultRecipients = {
    items: [],
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  return (
    <CampaignReportClient
      campaignId={id}
      reportDetail={reportResult.data}
      recipientsData={
        recipientsResult.success && recipientsResult.data
          ? recipientsResult.data
          : defaultRecipients
      }
      linkData={linkResult.success && linkResult.data ? linkResult.data : null}
    />
  );
}
