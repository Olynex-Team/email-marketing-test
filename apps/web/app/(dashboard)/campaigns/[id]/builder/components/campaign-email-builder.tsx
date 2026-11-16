"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FigmaEmailStudio } from "../../../../../../components/email-builder";
import {
  sendTestEmail,
  updateCampaignContent,
} from "../../../../../../lib/actions/campaigns";
import type { CampaignContent, CampaignStatus } from "../../../types";
import { CAMPAIGN_STATUS_COLORS, CAMPAIGN_STATUS_LABELS } from "../../../utils";

interface CampaignEmailBuilderProps {
  campaignId: string;
  campaignName: string;
  campaignStatus: CampaignStatus;
  initialContent?: CampaignContent | null;
}

export function CampaignEmailBuilder({
  campaignId,
  campaignName,
  campaignStatus,
  initialContent,
}: CampaignEmailBuilderProps) {
  const router = useRouter();
  const isLocked = campaignStatus !== "DRAFT" && campaignStatus !== "READY";

  return (
    <FigmaEmailStudio
      title={campaignName}
      backHref={`/campaigns/${campaignId}/wizard`}
      backLabel="Campaign Wizard"
      statusBadge={{
        label: CAMPAIGN_STATUS_LABELS[campaignStatus] || campaignStatus,
        className: CAMPAIGN_STATUS_COLORS[campaignStatus] || "",
      }}
      disabled={isLocked}
      disabledReason="Campaign content is locked once scheduled or sent."
      initialBuilderContent={initialContent?.builderContent ?? null}
      initialSubject={initialContent?.subject || campaignName}
      initialPreviewText={initialContent?.previewText || ""}
      showEnvelopeFields={true}
      saveBeforeTest={!isLocked}
      onSave={async ({ builderContent, subject, previewText }) => {
        const res = await updateCampaignContent(campaignId, {
          subject,
          previewText,
          builderContent,
          editorMode: "BUILDER",
        });

        if (res.success) {
          router.refresh();
          return { success: true };
        }
        return { success: false, error: res.error };
      }}
      onSendTest={async ({ email }) => {
        const res = await sendTestEmail(campaignId, { email });
        if (res.success) {
          return {
            success: true,
            message: res.data?.message || `Queued test email to ${email}.`,
          };
        }
        return { success: false, error: res.error };
      }}
    />
  );
}
