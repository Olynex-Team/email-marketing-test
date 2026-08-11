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
