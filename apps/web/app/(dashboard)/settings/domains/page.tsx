import { Metadata } from 'next';
import { getDomains } from '../../../../lib/actions/domains';
import { getEmailProviders } from '../../../../lib/actions/email-providers';
import { SettingsNavTabs } from '../components/settings-nav-tabs';
import { DomainsClient } from './components/domains-client';

export const metadata: Metadata = {
  title: 'Domains | Settings',
  description: 'Manage verified domains for sending and tracking.',
};

export default async function DomainsPage() {
  const [domainsResponse, providersResponse] = await Promise.all([
    getDomains().catch(() => ({ success: false, data: [] })),
    getEmailProviders({ status: 'ACTIVE', limit: 100 }).catch(() => ({ success: false, data: { items: [], total: 0, page: 1, limit: 100, totalPages: 1 } }))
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

      <DomainsClient 
        initialDomains={domainsResponse.data || []} 
        providers={providersResponse.data?.items || []} 
      />
    </div>
  );
}
