"use server";

import { revalidatePath } from "next/cache";
import { serverFetch } from "../api/server";
import type {
  CreateApiKeyDto,
  RotateApiKeyDto,
  QueryApiKeysDto,
  QueryApiKeysInput,
  ApiKeyScope,
} from "@repo/validation";

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  revokedAt: string | null;
  createdById: string | null;
}

export interface ApiKeysListResponse {
  data: ApiKeyItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiKeyCreatedResult {
  id: string;
  name: string;
  keyPrefix: string;
  secretKey: string; // Plaintext token shown ONLY ONCE
  scopes: string[];
  expiresAt: string | null;
  createdAt: string;
}

export async function getApiKeys(
  query: QueryApiKeysInput = {},
): Promise<ApiKeysListResponse> {
  const searchParams = new URLSearchParams();
  if (query.page) searchParams.set("page", String(query.page));
  if (query.limit) searchParams.set("limit", String(query.limit));
  if (query.status) searchParams.set("status", query.status);
  if (query.search) searchParams.set("search", query.search);

  const queryStr = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return serverFetch<ApiKeysListResponse>(`/api-keys${queryStr}`, {
    cache: "no-store",
  });
}

export async function getApiKey(id: string): Promise<ApiKeyItem> {
  return serverFetch<ApiKeyItem>(`/api-keys/${id}`, {
    cache: "no-store",
  });
}

export async function createApiKey(
  dto: CreateApiKeyDto,
): Promise<ApiKeyCreatedResult> {
  const result = await serverFetch<ApiKeyCreatedResult>("/api-keys", {
    method: "POST",
    body: dto,
  });

  revalidatePath("/settings/api-keys");
  return result;
}

export async function revokeApiKey(id: string): Promise<ApiKeyItem> {
  const result = await serverFetch<ApiKeyItem>(`/api-keys/${id}/revoke`, {
    method: "POST",
  });

  revalidatePath("/settings/api-keys");
  return result;
}

export async function rotateApiKey(
  id: string,
  dto: RotateApiKeyDto,
): Promise<ApiKeyCreatedResult> {
  const result = await serverFetch<ApiKeyCreatedResult>(
    `/api-keys/${id}/rotate`,
    {
      method: "POST",
      body: dto,
    },
  );

  revalidatePath("/settings/api-keys");
  return result;
}

export async function getAvailableScopes(): Promise<ApiKeyScope[]> {
  return serverFetch<ApiKeyScope[]>("/api-keys/scopes", {
    cache: "force-cache",
  });
}
