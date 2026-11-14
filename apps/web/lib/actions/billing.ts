"use server";

import { revalidatePath } from "next/cache";
import { serverFetch } from "../api/server";

export interface BillingInfo {
  id: string;
  accountId: string;
  plan: "FREE" | "STARTER" | "PRO" | "BUSINESS";
  subscriptionStatus: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface UsageQuotaInfo {
  periodStart: string;
  periodEnd: string;
  emailsUsed: number;
  emailLimit: number;
  campaignEmailsUsed: number;
  campaignEmailLimit: number;
}

export async function getBillingInfo(): Promise<{
  success: boolean;
  data?: BillingInfo;
  error?: string;
}> {
  try {
    const data = await serverFetch<BillingInfo>("/billing", {
      cache: "no-store",
    });
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch billing info",
    };
  }
}

export async function getUsageQuota(): Promise<{
  success: boolean;
  data?: UsageQuotaInfo;
  error?: string;
}> {
  try {
    const data = await serverFetch<UsageQuotaInfo>("/usage/quota", {
      cache: "no-store",
    });
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch usage quota",
    };
  }
}

export async function createCheckoutSession(plan: string) {
  try {
    const data = await serverFetch<{ url: string }>("/billing/checkout", {
      method: "POST",
      body: { plan },
    });
    revalidatePath("/settings/billing");
    return { success: true, url: data.url };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to initiate checkout session",
    };
  }
}

export async function createPortalSession() {
  try {
    const data = await serverFetch<{ url: string }>("/billing/portal", {
      method: "POST",
    });
    return { success: true, url: data.url };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to open billing portal",
    };
  }
}
