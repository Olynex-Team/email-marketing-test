import { Metadata } from 'next';
import { getApiKeys, getAvailableScopes } from '../../../../lib/actions/api-keys';
import { SettingsNavTabs } from '../components/settings-nav-tabs';
import { ApiKeysClient } from './components/api-keys-client';

export const metadata: Metadata = {
  title: 'API Keys & Access | Settings',
  description: 'Manage REST API keys, permissions, and security tokens for Public API v1.',
};

export default async function ApiKeysPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; search?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const status = params.status as any;
  const search = params.search;

  const [keysResponse, availableScopes] = await Promise.all([
    getApiKeys({ page, limit: 20, status, search }).catch(() => ({
      data: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
    })),
    getAvailableScopes().catch(() => [
      'contacts:read',
      'contacts:write',
      'lists:read',
      'lists:write',
      'tags:read',
      'tags:write',
      'segments:read',
      'campaigns:read',
      'campaigns:write',
      'templates:read',
      'forms:read',
      'forms:write',
      'landing_pages:read',
      'landing_pages:write',
      'reports:read',
      'tracking:read',
    ] as any),
  ]);

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account configuration, delivery providers, sender identities, and API credentials.
        </p>
      </div>

      <SettingsNavTabs />

      <ApiKeysClient
        initialKeys={keysResponse.data}
        total={keysResponse.meta.total}
        currentPage={keysResponse.meta.page}
        totalPages={keysResponse.meta.totalPages}
        availableScopes={availableScopes}
      />
    </div>
  );
}
