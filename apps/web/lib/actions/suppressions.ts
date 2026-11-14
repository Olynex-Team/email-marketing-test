"use server";

import { revalidatePath } from "next/cache";
import { serverFetch } from "../api/server";

export type SuppressionReasonType =
  | "UNSUBSCRIBED"
  | "HARD_BOUNCE"
  | "COMPLAINT"
  | "MANUAL"
  | "DOMAIN"
  | "SYSTEM";

export interface SuppressionRecordItem {
  id: string;
  accountId: string;
  email: string;
  reason: SuppressionReasonType;
  source: string;
  notes: string | null;
  active: boolean;
  suppressedAt: string;
  restoredAt: string | null;
}

export async function getSuppressions(params?: {
  skip?: number;
  take?: number;
  reason?: string;
  search?: string;
}): Promise<{
  success: boolean;
  data: { items: SuppressionRecordItem[]; total: number };
  error?: string;
}> {
  try {
    const query = new URLSearchParams();
    if (params?.skip !== undefined) query.set("skip", String(params.skip));
    if (params?.take !== undefined) query.set("take", String(params.take));
    if (params?.reason) query.set("reason", params.reason);
    if (params?.search) query.set("search", params.search);

    const qs = query.toString();
    const data = await serverFetch<{
      items: SuppressionRecordItem[];
      total: number;
    }>(`/suppressions${qs ? `?${qs}` : ""}`, { cache: "no-store" });

    return {
      success: true,
      data: {
        items: Array.isArray(data?.items) ? data.items : [],
        total: typeof data?.total === "number" ? data.total : 0,
      },
    };
  } catch (error: unknown) {
    return {
      success: false,
      data: { items: [], total: 0 },
      error:
        error instanceof Error ? error.message : "Failed to load suppressions",
    };
  }
}

export async function createSuppression(payload: {
  email: string;
  reason: SuppressionReasonType;
  notes?: string;
}) {
  try {
    const data = await serverFetch<SuppressionRecordItem>("/suppressions", {
      method: "POST",
      body: payload,
    });
    revalidatePath("/audience/suppressions");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create suppression record",
    };
  }
}

export async function restoreSuppression(id: string) {
  try {
    const data = await serverFetch<SuppressionRecordItem>(
      `/suppressions/${id}/restore`,
      { method: "POST" },
    );
    revalidatePath("/audience/suppressions");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to restore suppressed email",
    };
  }
}

export async function exportSuppressions(params?: {
  reason?: SuppressionReasonType;
  active?: boolean;
  search?: string;
}) {
  try {
    const data = await serverFetch<{ jobId: string }>("/suppressions/export", {
      method: "POST",
      body: params || {},
    });
    return { success: true, jobId: data.jobId };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to export suppressions",
    };
  }
}
