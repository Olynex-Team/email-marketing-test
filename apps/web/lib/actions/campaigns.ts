"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type {
  Campaign,
  CampaignStatus,
  CampaignAudienceData,
  AudienceDefinition,
  AudiencePreviewResponse,
  CampaignContentData,
  CampaignContent,
  CampaignOverviewData,
  CampaignRecipientsResponse,
  CampaignEventsResponse,
  CampaignReadinessResponse,
  CampaignReadinessError,
  CampaignReadinessChecks,
} from "../../app/(dashboard)/campaigns/types";
import type {
  PreviewCampaignAudienceInput,
  UpdateCampaignContentInput,
  SelectCampaignTemplateInput,
  SendTestEmailInput,
  ScheduleCampaignInput,
  CampaignProgress,
  AudienceSnapshot,
  QueryCampaignRecipientsInput,
  RetryCampaignInput,
} from "@repo/validation";

export async function createCampaign(data: {
  name: string;
  description?: string | null;
  senderIdentityId?: string | null;
}) {
  try {
    const result = await serverFetch<Campaign>("/campaigns", {
      method: "POST",
      body: data,
    });
    revalidatePath("/campaigns");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create campaign";
    return { success: false, error: message };
  }
}

export async function updateCampaign(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    status?: CampaignStatus;
    senderIdentityId?: string | null;
  },
) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update campaign";
    return { success: false, error: message };
  }
}

export async function deleteCampaign(id: string) {
  try {
    await serverFetch(`/campaigns/${id}`, { method: "DELETE" });
    revalidatePath("/campaigns");
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete campaign";
    return { success: false, error: message };
  }
}

export async function duplicateCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/duplicate`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to duplicate campaign";
    return { success: false, error: message };
  }
}

export async function archiveCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/archive`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to archive campaign";
    return { success: false, error: message };
  }
}

export async function getCampaignAudience(id: string) {
  try {
    const result = await serverFetch<CampaignAudienceData>(
      `/campaigns/${id}/audience`,
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load audience";
    return { success: false, error: message };
  }
}

export async function updateCampaignAudience(
  id: string,
  data: AudienceDefinition,
) {
  try {
    const result = await serverFetch<{
      success: boolean;
      audience: AudienceDefinition;
      audienceSnapshot: AudienceSnapshot | null;
      recipientCount: number;
    }>(`/campaigns/${id}/audience`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update audience";
    return { success: false, error: message };
  }
}

export async function previewCampaignAudience(
  id: string,
  params: PreviewCampaignAudienceInput,
) {
  try {
    const result = await serverFetch<AudiencePreviewResponse>(
      `/campaigns/${id}/audience/preview`,
      {
        method: "POST",
        body: params,
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to preview audience";
    return { success: false, error: message };
  }
}

export async function refreshCampaignAudience(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      audience: AudienceDefinition;
      audienceSnapshot: AudienceSnapshot | null;
      recipientCount: number;
    }>(`/campaigns/${id}/audience/refresh`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to refresh audience";
    return { success: false, error: message };
  }
}

export async function getCampaignContent(id: string) {
  try {
    const result = await serverFetch<CampaignContentData>(
      `/campaigns/${id}/content`,
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load campaign content";
    return { success: false, error: message };
  }
}

export async function updateCampaignContent(
  id: string,
  data: UpdateCampaignContentInput,
) {
  try {
    const result = await serverFetch<{
      success: boolean;
      content: CampaignContent;
    }>(`/campaigns/${id}/content`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    revalidatePath(`/campaigns/${id}/builder`);
    return { success: true, data: result.content };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update campaign content";
    return { success: false, error: message };
  }
}

export async function selectCampaignTemplate(
  id: string,
  data: SelectCampaignTemplateInput,
) {
  try {
    const result = await serverFetch<{
      success: boolean;
      content: CampaignContent;
    }>(`/campaigns/${id}/content/template`, {
      method: "POST",
      body: data,
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    revalidatePath(`/campaigns/${id}/builder`);
    return { success: true, data: result.content };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to apply template";
    return { success: false, error: message };
  }
}

export async function resetCampaignContent(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      content: CampaignContent;
    }>(`/campaigns/${id}/content/reset`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    revalidatePath(`/campaigns/${id}/builder`);
    return { success: true, data: result.content };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to reset campaign content";
    return { success: false, error: message };
  }
}

export async function sendTestEmail(id: string, data: SendTestEmailInput) {
  try {
    const result = await serverFetch<{ success: boolean; message: string }>(
      `/campaigns/${id}/test`,
      {
        method: "POST",
        body: data,
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to send test email";
    return { success: false, error: message };
  }
}

export async function sendCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/send`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to send campaign";
    return { success: false, error: message };
  }
}

export async function scheduleCampaign(
  id: string,
  data: ScheduleCampaignInput,
) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/schedule`, {
      method: "POST",
      body: data,
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to schedule campaign";
    return { success: false, error: message };
  }
}

export async function cancelCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/cancel`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to cancel campaign";
    return { success: false, error: message };
  }
}

export async function getCampaignProgress(id: string) {
  try {
    const result = await serverFetch<CampaignProgress>(
      `/campaigns/${id}/progress`,
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get progress";
    return { success: false, error: message };
  }
}

export async function getCampaignOverview(id: string) {
  try {
    const result = await serverFetch<CampaignOverviewData>(
      `/campaigns/${id}/overview`,
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to get campaign overview";
    return { success: false, error: message };
  }
}

export async function getCampaignRecipients(
  id: string,
  params?: QueryCampaignRecipientsInput,
) {
  try {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.status) query.set("status", params.status);
    if (params?.search) query.set("search", params.search);

    const queryString = query.toString();
    const endpoint = `/campaigns/${id}/recipients${queryString ? `?${queryString}` : ""}`;
    const result = await serverFetch<CampaignRecipientsResponse>(endpoint);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to get campaign recipients";
    return { success: false, error: message };
  }
}

export async function getCampaignEvents(id: string) {
  try {
    const result = await serverFetch<CampaignEventsResponse>(
      `/campaigns/${id}/events`,
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get campaign events";
    return { success: false, error: message };
  }
}

export async function retryCampaign(id: string, data?: RetryCampaignInput) {
  try {
    const result = await serverFetch<{
      success: boolean;
      message: string;
      retriedCount: number;
    }>(`/campaigns/${id}/retry`, {
      method: "POST",
      body: data || {},
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to retry campaign";
    return { success: false, error: message };
  }
}

export async function pauseCampaign(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      status: CampaignStatus;
      message: string;
    }>(`/campaigns/${id}/pause`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to pause campaign";
    return { success: false, error: message };
  }
}

export async function resumeCampaign(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      status: CampaignStatus;
      message: string;
    }>(`/campaigns/${id}/resume`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to resume campaign";
    return { success: false, error: message };
  }
}

export async function recoverCampaignFailedRecipients(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      recoveredCount: number;
    }>(`/campaigns/${id}/recover`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to recover failed recipients";
    return { success: false, error: message };
  }
}

export async function getCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}`, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to get campaign";
    return { success: false, error: message };
  }
}

export async function getCampaignReadiness(id: string) {
  try {
    const result = await serverFetch<CampaignReadinessResponse>(
      `/campaigns/${id}/readiness`,
      {
        cache: "no-store",
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to check campaign readiness";
    return { success: false, error: message };
  }
}

export async function prepareCampaignForDelivery(id: string) {
  try {
    const result = await serverFetch<{
      success: boolean;
      ready: boolean;
      status: CampaignStatus;
      errors: CampaignReadinessError[];
      checks: CampaignReadinessChecks;
      campaign?: Campaign;
    }>(`/campaigns/${id}/prepare`, {
      method: "POST",
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to prepare campaign for delivery";
    return { success: false, error: message };
  }
}

export async function resendUnopenedCampaign(id: string) {
  try {
    const result = await serverFetch<{
      success?: boolean;
      message?: string;
      queuedCount?: number;
      retriedCount?: number;
      newCampaignId?: string;
    }>(`/campaigns/${id}/resend-unopened`, {
      method: "POST",
      body: {},
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to resend campaign to unopened recipients";
    return { success: false, error: message };
  }
}
