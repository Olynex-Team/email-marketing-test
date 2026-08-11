"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type { WebhookEvent } from "@repo/validation";

export interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  events: WebhookEvent[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookDelivery {
  id: string;
  eventId: string;
  eventType: string;
  attempt: number;
  requestPayload?: any;
  responseStatus?: number;
  responseError?: string;
  durationMs?: number;
  createdAt: string;
}

export async function getWebhooks() {
  const response = await serverFetch<{ data: WebhookEndpoint[] }>(
    "/outbound-webhooks",
    {
      cache: "no-store",
    },
  );
  return response.data || [];
}

export async function createWebhook(data: {
  name: string;
  url: string;
  events: WebhookEvent[];
  enabled?: boolean;
}) {
  const response = await serverFetch<WebhookEndpoint & { secret: string }>(
    "/outbound-webhooks",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );

  revalidatePath("/settings/webhooks");
  return response;
}

export async function updateWebhook(
  id: string,
  data: {
    name?: string;
    url?: string;
    events?: WebhookEvent[];
    enabled?: boolean;
  },
) {
  const response = await serverFetch<WebhookEndpoint>(
    `/outbound-webhooks/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );

  revalidatePath("/settings/webhooks");
  return response;
}

export async function deleteWebhook(id: string) {
  await serverFetch(`/outbound-webhooks/${id}`, {
    method: "DELETE",
  });

  revalidatePath("/settings/webhooks");
}

export async function regenerateWebhookSecret(id: string) {
  const response = await serverFetch<WebhookEndpoint & { secret: string }>(
    `/outbound-webhooks/${id}/secret/regenerate`,
    {
      method: "POST",
    },
  );

  revalidatePath("/settings/webhooks");
  return response;
}

export async function getWebhookById(id: string) {
  const response = await serverFetch<WebhookEndpoint>(`/outbound-webhooks/${id}`, {
    cache: "no-store",
  });
  return response;
}

export async function listWebhookDeliveries(id: string, page = 1, limit = 10) {
  const response = await serverFetch<{ items: WebhookDelivery[]; total: number; page: number; limit: number; totalPages: number }>(
    `/outbound-webhooks/${id}/deliveries?page=${page}&limit=${limit}`,
    {
      cache: "no-store",
    },
  );
  return response;
}

export async function getWebhookDeliveryDetail(id: string, deliveryId: string) {
  const response = await serverFetch<WebhookDelivery>(
    `/outbound-webhooks/${id}/deliveries/${deliveryId}`,
    {
      cache: "no-store",
    },
  );
  return response;
}

export async function triggerTestWebhook(id: string) {
  const response = await serverFetch<{ success: boolean; eventId: string }>(
    `/outbound-webhooks/${id}/test`,
    {
      method: "POST",
    },
  );
  return response;
}
