'use server';

import { revalidatePath } from 'next/cache';
import { serverFetch } from '../api/server';
import type { CreateDomainInput, UpdateDomainInput } from '@repo/validation';
export type DomainStatus = 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
export type DomainVerificationStatus = 'PENDING' | 'VERIFYING' | 'VERIFIED' | 'FAILED';
export type DomainPurpose = 'SENDING' | 'TRACKING' | 'API';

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

export async function getDomains(): Promise<{ success: boolean; data: DomainItem[] }> {
  return serverFetch<{ success: boolean; data: DomainItem[] }>('/domains', {
    cache: 'no-store',
  });
}

export async function getDomain(id: string): Promise<{ success: boolean; data: DomainItem }> {
  return serverFetch<{ success: boolean; data: DomainItem }>(`/domains/${id}`, {
    cache: 'no-store',
  });
}

export async function createDomain(dto: CreateDomainInput): Promise<{ success: boolean; data: DomainItem }> {
  const result = await serverFetch<{ success: boolean; data: DomainItem }>('/domains', {
    method: 'POST',
    body: dto,
  });

  revalidatePath('/settings/domains');
  return result;
}

export async function updateDomain(id: string, dto: UpdateDomainInput): Promise<{ success: boolean; data: DomainItem }> {
  const result = await serverFetch<{ success: boolean; data: DomainItem }>(`/domains/${id}`, {
    method: 'PATCH',
    body: dto,
  });

  revalidatePath('/settings/domains');
  return result;
}

export async function deleteDomain(id: string): Promise<{ success: boolean }> {
  const result = await serverFetch<{ success: boolean }>(`/domains/${id}`, {
    method: 'DELETE',
  });

  revalidatePath('/settings/domains');
  return result;
}

export async function getDnsRecords(id: string): Promise<{ success: boolean; data: DomainDnsRecord[] }> {
  return serverFetch<{ success: boolean; data: DomainDnsRecord[] }>(`/domains/${id}/dns-records`, {
    cache: 'no-store',
  });
}

export async function verifyDomain(id: string): Promise<{ success: boolean; data: { status: DomainVerificationStatus } }> {
  const result = await serverFetch<{ success: boolean; data: { status: DomainVerificationStatus } }>(`/domains/${id}/verify`, {
    method: 'POST',
  });

  revalidatePath('/settings/domains');
  return result;
}

export async function checkDns(id: string): Promise<{ success: boolean; data: any }> {
  const result = await serverFetch<{ success: boolean; data: any }>(`/domains/${id}/check-dns`, {
    method: 'POST',
  });

  revalidatePath('/settings/domains');
  return result;
}
