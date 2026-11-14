"use server";

import { revalidatePath } from "next/cache";
import { serverFetch } from "../api/server";
import type { CreateDomainInput, UpdateDomainInput } from "@repo/validation";
export type DomainStatus = "ACTIVE" | "SUSPENDED" | "ARCHIVED";
export type DomainVerificationStatus =
  | "PENDING"
  | "VERIFYING"
  | "VERIFIED"
  | "FAILED";
export type DomainPurpose = "SENDING" | "TRACKING" | "API";

export interface DomainItem {
  id: string;
  domain: string;
  status: DomainStatus;
  verificationStatus: DomainVerificationStatus;
  purposes: DomainPurpose[];
  providerId: string | null;
  verifiedAt: string | null;
  lastCheckedAt: string | null;
  failureReason: string | null;
  spfStatus: string | null;
  dmarcStatus: string | null;
  mailFromDomain?: string | null;
  mailFromStatus?: string | null;
  dnsRecords?: DomainDnsRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface DomainDnsRecord {
  type: string;
  hostname: string;
  value: string;
  purpose: string;
  status: string;
}

export async function getDomains(): Promise<{
  success: boolean;
  data: DomainItem[];
}> {
  try {
    const result = await serverFetch<DomainItem[]>("/domains", {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch domains";
    return { success: false, data: [], error: message } as any;
  }
}

export async function getDomain(
  id: string,
): Promise<{ success: boolean; data: DomainItem }> {
  try {
    const result = await serverFetch<DomainItem>(`/domains/${id}`, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch domain";
    throw new Error(message);
  }
}

export async function createDomain(
  dto: CreateDomainInput,
): Promise<{ success: boolean; data: DomainItem }> {
  try {
    const result = await serverFetch<DomainItem>("/domains", {
      method: "POST",
      body: dto,
    });
    revalidatePath("/settings/domains");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create domain";
    throw new Error(message);
  }
}

export async function updateDomain(
  id: string,
  dto: UpdateDomainInput,
): Promise<{ success: boolean; data: DomainItem }> {
  try {
    const result = await serverFetch<DomainItem>(`/domains/${id}`, {
      method: "PATCH",
      body: dto,
    });
    revalidatePath("/settings/domains");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update domain";
    throw new Error(message);
  }
}

export async function deleteDomain(id: string): Promise<{ success: boolean }> {
  try {
    await serverFetch<any>(`/domains/${id}`, {
      method: "DELETE",
    });
    revalidatePath("/settings/domains");
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete domain";
    throw new Error(message);
  }
}

export async function getDnsRecords(
  id: string,
): Promise<{ success: boolean; data: DomainDnsRecord[] }> {
  try {
    const result = await serverFetch<DomainDnsRecord[]>(
      `/domains/${id}/dns-records`,
      {
        cache: "no-store",
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch DNS records";
    return { success: false, data: [], error: message } as any;
  }
}

export async function verifyDomain(
  id: string,
): Promise<{ success: boolean; data: { status: DomainVerificationStatus } }> {
  try {
    const result = await serverFetch<{ status: DomainVerificationStatus }>(
      `/domains/${id}/verify`,
      {
        method: "POST",
      },
    );
    revalidatePath("/settings/domains");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to verify domain";
    throw new Error(message);
  }
}

export async function checkDns(
  id: string,
): Promise<{ success: boolean; data: any }> {
  try {
    const result = await serverFetch<any>(`/domains/${id}/check-dns`, {
      method: "POST",
    });
    revalidatePath("/settings/domains");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to check DNS";
    throw new Error(message);
  }
}

export async function configureMailFrom(
  id: string,
  subdomain?: string,
): Promise<{ success: boolean; data: any }> {
  try {
    const result = await serverFetch<any>(`/domains/${id}/mail-from`, {
      method: "POST",
      body: { subdomain: subdomain || "bounce" },
    });
    revalidatePath("/settings/domains");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to configure Custom MAIL FROM";
    throw new Error(message);
  }
}
