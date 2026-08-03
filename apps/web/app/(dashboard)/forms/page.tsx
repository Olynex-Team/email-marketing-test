import React from 'react';
import { FormsTable } from './components/forms-table';
import { serverFetch } from '../../../lib/api/server';
import type { FormsResponse } from './types';

export const metadata = {
  title: 'Web Forms | Olynex',
  description: 'Create embeddable signup forms to capture subscribers automatically.',
};

export default async function FormsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = (resolvedSearchParams.search as string) || '';
  const status = (resolvedSearchParams.status as string) || '';

  let formsRes: FormsResponse = {
    data: [],
    meta: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    },
  };

  try {
    const query = new URLSearchParams();
    query.set('page', page.toString());
    query.set('limit', '10');
    if (search) query.set('search', search);
    if (status) query.set('status', status);

    formsRes = await serverFetch<FormsResponse>(
      `/forms?${query.toString()}`,
      {
        cache: 'no-store',
      },
    );
  } catch {
    formsRes = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    };
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Web Forms</h1>
        <p className="text-muted-foreground text-sm">
          Design and embed signup forms to collect subscriber information and grow your audience.
        </p>
      </div>

      {/* Forms Table */}
      <FormsTable
        initialData={formsRes}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
