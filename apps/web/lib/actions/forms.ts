'use server';

import { serverFetch } from '../api/server';
import { revalidatePath } from 'next/cache';
import type {
  Form,
  FormOptionsResponse,
  FormField,
} from '../../app/(dashboard)/forms/types';

export async function createForm(formData: {
  name: string;
  description?: string | null;
  fields: FormField[];
  listId?: string | null;
  tags?: string[];
}) {
  try {
    const data = await serverFetch<Form>('/forms', {
      method: 'POST',
      body: formData,
    });

    revalidatePath('/forms');
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to create form';
    return {
      success: false,
      error: message,
    };
  }
}

export async function updateForm(
  id: string,
  formData: {
    name?: string;
    description?: string | null;
    fields?: FormField[];
    listId?: string | null;
    tags?: string[];
    status?: 'ACTIVE' | 'ARCHIVED';
  },
) {
  try {
    const data = await serverFetch<Form>(`/forms/${id}`, {
      method: 'PATCH',
      body: formData,
    });

    revalidatePath('/forms');
    revalidatePath(`/forms/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to update form';
    return {
      success: false,
      error: message,
    };
  }
}

export async function deleteForm(id: string) {
  try {
    await serverFetch(`/forms/${id}`, {
      method: 'DELETE',
    });

    revalidatePath('/forms');
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete form';
    return {
      success: false,
      error: message,
    };
  }
}

export async function getFormOptions() {
  try {
    const data = await serverFetch<FormOptionsResponse>('/forms/options', {
      cache: 'no-store',
    });

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to load form options';
    return {
      success: false,
      error: message,
    };
  }
}
