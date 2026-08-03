'use server';

import { serverFetch } from '../api/server';
import { revalidatePath } from 'next/cache';
import type { Campaign, CampaignStatus } from '../../app/(dashboard)/campaigns/types';

export async function createCampaign(data: {
  name: string;
  description?: string | null;
}) {
  try {
    const result = await serverFetch<Campaign>('/campaigns', {
      method: 'POST',
      body: data,
    });
    revalidatePath('/campaigns');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to create campaign';
    return { success: false, error: message };
  }
}

export async function updateCampaign(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    status?: CampaignStatus;
  },
) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}`, {
      method: 'PATCH',
      body: data,
    });
    revalidatePath('/campaigns');
    revalidatePath(`/campaigns/${id}`);
    revalidatePath(`/campaigns/${id}/wizard`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to update campaign';
    return { success: false, error: message };
  }
}

export async function deleteCampaign(id: string) {
  try {
    await serverFetch(`/campaigns/${id}`, { method: 'DELETE' });
    revalidatePath('/campaigns');
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete campaign';
    return { success: false, error: message };
  }
}

export async function duplicateCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/duplicate`, {
      method: 'POST',
    });
    revalidatePath('/campaigns');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to duplicate campaign';
    return { success: false, error: message };
  }
}

export async function archiveCampaign(id: string) {
  try {
    const result = await serverFetch<Campaign>(`/campaigns/${id}/archive`, {
      method: 'POST',
    });
    revalidatePath('/campaigns');
    revalidatePath(`/campaigns/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to archive campaign';
    return { success: false, error: message };
  }
}
