"use server";

import { serverFetch } from "../api/server";
import type {
  QueryDashboardReportsDto,
  QueryCampaignReportsDto,
  QueryRecipientActivityDto,
  QueryDeliveryStatsDto,
  ExportReportDto,
  DashboardOverviewResponse,
  CampaignReportsListResponse,
  CampaignReportDetailResponse,
  RecipientActivityResponse,
  RecipientTimelineResponse,
  DeliveryStatsResponse,
  LiveCampaignProgressResponse,
  LinkAnalyticsResponse,
} from "@repo/validation";

export async function getReportsDashboard(
  query: QueryDashboardReportsDto = {},
) {
  try {
    const params = new URLSearchParams();
    if (query.dateRange) params.append("dateRange", query.dateRange);
    if (query.startDate) params.append("startDate", query.startDate);
    if (query.endDate) params.append("endDate", query.endDate);
    if (query.providerId) params.append("providerId", query.providerId);
    if (query.senderIdentityId)
      params.append("senderIdentityId", query.senderIdentityId);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const data = await serverFetch<DashboardOverviewResponse>(
      `/reports/dashboard${queryString}`,
      {
        revalidate: 30,
        tags: ["reports-dashboard"],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch reports dashboard";
    return { success: false, error: message };
  }
}

export async function getCampaignReportsList(
  query: QueryCampaignReportsDto = {},
) {
  try {
    const params = new URLSearchParams();
    if (query.page) params.append("page", String(query.page));
    if (query.limit) params.append("limit", String(query.limit));
    if (query.search) params.append("search", query.search);
    if (query.status) params.append("status", query.status);
    if (query.dateRange) params.append("dateRange", query.dateRange);
    if (query.startDate) params.append("startDate", query.startDate);
    if (query.endDate) params.append("endDate", query.endDate);
    if (query.providerId) params.append("providerId", query.providerId);
    if (query.senderIdentityId)
      params.append("senderIdentityId", query.senderIdentityId);
    if (query.sortBy) params.append("sortBy", query.sortBy);
    if (query.sortOrder) params.append("sortOrder", query.sortOrder);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const data = await serverFetch<CampaignReportsListResponse>(
      `/reports/campaigns${queryString}`,
      {
        revalidate: 30,
        tags: ["reports-campaigns-list"],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch campaign reports";
    return { success: false, error: message };
  }
}

export async function getCampaignReportDetail(campaignId: string) {
  try {
    const data = await serverFetch<CampaignReportDetailResponse>(
      `/reports/campaigns/${campaignId}`,
      {
        revalidate: 15,
        tags: [`reports-campaign-${campaignId}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch campaign report";
    return { success: false, error: message };
  }
}

export async function getCampaignRecipientsActivity(
  campaignId: string,
  query: QueryRecipientActivityDto = {},
) {
  try {
    const params = new URLSearchParams();
    if (query.page) params.append("page", String(query.page));
    if (query.limit) params.append("limit", String(query.limit));
    if (query.search) params.append("search", query.search);
    if (query.deliveryStatus)
      params.append("deliveryStatus", query.deliveryStatus);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const data = await serverFetch<RecipientActivityResponse>(
      `/reports/campaigns/${campaignId}/recipients${queryString}`,
      {
        revalidate: 10,
        tags: [`reports-recipients-${campaignId}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch recipient activity";
    return { success: false, error: message };
  }
}

export async function getRecipientTimeline(
  campaignId: string,
  recipientId: string,
) {
  try {
    const data = await serverFetch<RecipientTimelineResponse>(
      `/reports/campaigns/${campaignId}/recipients/${recipientId}/timeline`,
      {
        revalidate: 5,
        tags: [`reports-timeline-${recipientId}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch recipient timeline";
    return { success: false, error: message };
  }
}

export async function getLiveCampaignProgress(campaignId: string) {
  try {
    const data = await serverFetch<LiveCampaignProgressResponse>(
      `/reports/campaigns/${campaignId}/progress`,
      {
        revalidate: 0,
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch campaign progress";
    return { success: false, error: message };
  }
}

export async function getLinkAnalytics(campaignId: string) {
  try {
    const data = await serverFetch<LinkAnalyticsResponse>(
      `/reports/campaigns/${campaignId}/links`,
      {
        revalidate: 30,
        tags: [`reports-links-${campaignId}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch link analytics";
    return { success: false, error: message };
  }
}
