'use server';

import { serverFetch } from '../api/server';
import { revalidatePath } from 'next/cache';
import type {
  Segment,
  SegmentContactsResponse,
  FilterOptionsResponse,
  SegmentRules,
} from '../../app/(dashboard)/audience/segments/types';

export async function createSegment(formData: {
  name: string;
  description?: string;
  rules: SegmentRules;
}) {
  try {
    const data = await serverFetch<Segment>('/segments', {
      method: 'POST',
      body: formData,
    });

    revalidatePath('/audience/segments');
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to create segment';
    return {
      success: false,
      error: message,
    };
  }
}

export async function updateSegment(
  id: string,
  formData: {
    name?: string;
    description?: string | null;
    rules?: SegmentRules;
    status?: 'ACTIVE' | 'ARCHIVED';
  },
) {
  try {
    const data = await serverFetch<Segment>(`/segments/${id}`, {
      method: 'PATCH',
      body: formData,
    });

    revalidatePath('/audience/segments');
    revalidatePath(`/audience/segments/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to update segment';
    return {
      success: false,
      error: message,
    };
  }
}

export async function deleteSegment(id: string) {
  try {
    await serverFetch(`/segments/${id}`, {
      method: 'DELETE',
    });

    revalidatePath('/audience/segments');
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete segment';
    return {
      success: false,
      error: message,
    };
  }
}

export async function previewSegmentRules(
  rules: SegmentRules,
  page: number = 1,
  limit: number = 5,
  search?: string,
) {
  try {
    const data = await serverFetch<SegmentContactsResponse>(
      '/segments/preview',
      {
        method: 'POST',
        body: {
          rules,
          page,
          limit,
          search,
        },
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to preview segment rules';
    return {
      success: false,
      error: message,
    };
  }
}

export async function getSegmentFilterOptions() {
  try {
    const data = await serverFetch<FilterOptionsResponse>(
      '/segments/filter-options',
      {
        cache: 'no-store',
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to load filter options';
    return {
      success: false,
      error: message,
    };
  }
}
