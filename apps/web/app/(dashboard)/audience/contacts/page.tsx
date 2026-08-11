import React from 'react';
import { serverFetch } from '../../../../lib/api/server';
import type { ContactsResponseT } from '../../../../types/contacts';
import { ContactsTable } from '@/components/pages/audience/contacts/contacts-table';

export const metadata = {
  title: 'Contacts | Olynex',
};

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = (resolvedParams.search as string) || '';

  const res = await serverFetch<ContactsResponseT>(
    `/contacts?page=${page}&search=${search}`,
    {
      cache: 'no-store', // Always fetch fresh data
    },
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
        <p className="text-muted-foreground">
          Manage your email marketing audience.
        </p>
      </div>

      <ContactsTable
        contacts={res.data || []}
        meta={res.meta || { total: 0, page: 1, limit: 10, totalPages: 1 }}
      />
    </div>
  );
}
