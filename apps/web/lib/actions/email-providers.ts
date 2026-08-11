'use server';

import { serverFetch } from '../api/server';
import { revalidatePath } from 'next/cache';
import type {
  EmailProviderT,
  EmailProvidersResponseT,
  TestConnectionResultT,
} from '../../types/email-providers';
import type {
  CreateEmailProviderDto,
  UpdateEmailProviderDto,
  QueryEmailProvidersDto,
  TestEmailProviderDto,
} from '@repo/validation';

export async function getEmailProviders(
  query?: Partial<QueryEmailProvidersDto>,
) {
  try {
    const params = new URLSearchParams();
    if (query?.page) params.append('page', String(query.page));
    if (query?.limit) params.append('limit', String(query.limit));
    if (query?.search) params.append('search', query.search);
    if (query?.status) params.append('status', query.status);
    if (query?.type) params.append('type', query.type);

    const queryString = params.toString();
    const endpoint = queryString
      ? `/email-providers?${queryString}`
      : '/email-providers';

    const result = await serverFetch<EmailProvidersResponseT>(endpoint, {
      cache: 'no-store',
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to fetch email providers';
    return { success: false, error: message };
  }
}

export async function getEmailProvider(id: string) {
  try {
    const result = await serverFetch<EmailProviderT>(`/email-providers/${id}`, {
      cache: 'no-store',
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch email provider';
    return { success: false, error: message };
  }
}

export async function createEmailProvider(data: CreateEmailProviderDto) {
  try {
    const result = await serverFetch<EmailProviderT>('/email-providers', {
      method: 'POST',
      body: data,
    });
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to create email provider';
    return { success: false, error: message };
  }
}

export async function updateEmailProvider(
  id: string,
  data: UpdateEmailProviderDto,
) {
  try {
    const result = await serverFetch<EmailProviderT>(`/email-providers/${id}`, {
      method: 'PATCH',
      body: data,
    });
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to update email provider';
    return { success: false, error: message };
  }
}

export async function deleteEmailProvider(id: string) {
  try {
    const result = await serverFetch<{ success: boolean; message: string }>(
      `/email-providers/${id}`,
      {
        method: 'DELETE',
      },
    );
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to delete email provider';
    return { success: false, error: message };
  }
}

export async function testEmailProvider(
  id: string,
  data?: TestEmailProviderDto,
) {
  try {
    const result = await serverFetch<TestConnectionResultT>(
      `/email-providers/${id}/test`,
      {
        method: 'POST',
        body: data || {},
      },
    );
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Connection test failed';
    return { success: false, error: message };
  }
}

export async function setDefaultEmailProvider(id: string) {
  try {
    const result = await serverFetch<EmailProviderT>(
      `/email-providers/${id}/default`,
      {
        method: 'POST',
      },
    );
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to set default email provider';
    return { success: false, error: message };
  }
}

export async function enableEmailProvider(id: string) {
  try {
    const result = await serverFetch<EmailProviderT>(
      `/email-providers/${id}/enable`,
      {
        method: 'POST',
      },
    );
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to enable email provider';
    return { success: false, error: message };
  }
}

export async function disableEmailProvider(id: string) {
  try {
    const result = await serverFetch<EmailProviderT>(
      `/email-providers/${id}/disable`,
      {
        method: 'POST',
      },
    );
    revalidatePath('/settings/email-providers');
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to disable email provider';
    return { success: false, error: message };
  }
}
