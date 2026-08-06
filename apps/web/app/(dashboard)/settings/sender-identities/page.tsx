import React from 'react';
import { getSenderIdentities } from '../../../../lib/actions/sender-identities';
import { SenderManager } from './components/sender-manager';
import { SettingsNavTabs } from '../components/settings-nav-tabs';
import type { SenderIdentitiesResponse } from './types';

export const metadata = {
  title: 'Sender Identities | Settings | Olynex',
  description:
    'Manage verified From and Reply-To email identities for campaigns.',
};

export default async function SenderIdentitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const limit = Number(resolvedParams.limit) || 50;
  const search = (resolvedParams.search as string) || '';
  const status = (resolvedParams.status as string) || undefined;
  const providerId = (resolvedParams.providerId as string) || undefined;

  const res = await getSenderIdentities({
    page,
    limit,
    search: search || undefined,
    status: status as any,
    providerId: providerId || undefined,
  });

  const data: SenderIdentitiesResponse = (res.success && res.data) || {
    items: [],
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 1,
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto py-2">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">
          Email Infrastructure
        </h1>
        <p className="text-muted-foreground text-base">
          Connect and configure email transport infrastructure (AWS SES, Custom
          SMTP) and verified sender identities.
        </p>
      </div>

      <SettingsNavTabs />

      <SenderManager initialData={data} />
    </div>
  );
}
