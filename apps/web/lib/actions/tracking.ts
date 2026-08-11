"use server";

import { serverFetch } from "../api/server";
import type {
  QueryTrackingEventsDto,
  TrackingEventType,
  TrackingSource,
} from "@repo/validation";

export interface TrackingEventRecord {
  id: string;
  accountId: string;
  campaignId: string | null;
  campaignRecipientId: string | null;
  contactId: string;
  senderIdentityId: string | null;
  providerId: string | null;
  type: TrackingEventType;
  source: TrackingSource;
  providerMessageId: string | null;
  metadata: Record<string, unknown> | null;
  occurredAt: string;
  createdAt: string;
  contact?: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
  campaign?: {
    id: string;
    name: string;
  };
  senderIdentity?: {
    id: string;
    name: string;
    email: string;
  };
  provider?: {
    id: string;
    name: string;
    type: string;
  };
}

export interface TrackingEventsResponse {
  data: TrackingEventRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecipientTrackingTimelineResponse {
  recipient: {
    id: string;
    campaignId: string;
    contactId: string;
    deliveryStatus: string;
    failureReason: string | null;
    sentAt: string | null;
    failedAt: string | null;
  };
  events: TrackingEventRecord[];
}

/**
 * ListT and filter tracking events across the account.
 */
export async function getTrackingEvents(
  query?: Partial<QueryTrackingEventsDto>,
) {
  try {
    const params = new URLSearchParams();
    if (query?.page) params.append("page", String(query.page));
    if (query?.limit) params.append("limit", String(query.limit));
    if (query?.campaignId) params.append("campaignId", query.campaignId);
    if (query?.campaignRecipientId)
      params.append("campaignRecipientId", query.campaignRecipientId);
    if (query?.contactId) params.append("contactId", query.contactId);
    if (query?.senderIdentityId)
      params.append("senderIdentityId", query.senderIdentityId);
    if (query?.providerId) params.append("providerId", query.providerId);
    if (query?.type) params.append("type", query.type);
    if (query?.source) params.append("source", query.source);
    if (query?.providerMessageId)
      params.append("providerMessageId", query.providerMessageId);
    if (query?.startDate) params.append("startDate", query.startDate);
    if (query?.endDate) params.append("endDate", query.endDate);

    const queryString = params.toString();
    const endpoint = queryString
      ? `/tracking/events?${queryString}`
      : "/tracking/events";

    const result = await serverFetch<TrackingEventsResponse>(endpoint, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch tracking events";
    return { success: false, error: message };
  }
}

/**
 * Retrieve a single tracking event by ID.
 */
export async function getTrackingEvent(id: string) {
  try {
    const result = await serverFetch<TrackingEventRecord>(
      `/tracking/events/${id}`,
      {
        cache: "no-store",
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch tracking event";
    return { success: false, error: message };
  }
}

/**
 * Retrieve event stream for a specific campaign.
 */
export async function getCampaignTrackingEvents(
  campaignId: string,
  query?: Partial<QueryTrackingEventsDto>,
) {
  try {
    const params = new URLSearchParams();
    if (query?.page) params.append("page", String(query.page));
    if (query?.limit) params.append("limit", String(query.limit));
    if (query?.type) params.append("type", query.type);
    if (query?.source) params.append("source", query.source);

    const queryString = params.toString();
    const endpoint = queryString
      ? `/tracking/campaigns/${campaignId}?${queryString}`
      : `/tracking/campaigns/${campaignId}`;

    const result = await serverFetch<TrackingEventsResponse>(endpoint, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch campaign tracking events";
    return { success: false, error: message };
  }
}

/**
 * Retrieve chronological event timeline for a campaign recipient.
 */
export async function getRecipientTrackingEvents(recipientId: string) {
  try {
    const result = await serverFetch<RecipientTrackingTimelineResponse>(
      `/tracking/recipients/${recipientId}`,
      {
        cache: "no-store",
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch recipient tracking timeline";
    return { success: false, error: message };
  }
}

/**
 * Retrieve complete lifecycle tracking history for a contact.
 */
export async function getContactTrackingEvents(
  contactId: string,
  query?: Partial<QueryTrackingEventsDto>,
) {
  try {
    const params = new URLSearchParams();
    if (query?.page) params.append("page", String(query.page));
    if (query?.limit) params.append("limit", String(query.limit));
    if (query?.type) params.append("type", query.type);

    const queryString = params.toString();
    const endpoint = queryString
      ? `/tracking/contacts/${contactId}?${queryString}`
      : `/tracking/contacts/${contactId}`;

    const result = await serverFetch<TrackingEventsResponse>(endpoint, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch contact tracking events";
    return { success: false, error: message };
  }
}
