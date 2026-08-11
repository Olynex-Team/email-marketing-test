import { Metadata } from 'next';
import { getDomains } from '../../../../lib/actions/domains';
import { getEmailProviders } from '../../../../lib/actions/email-providers';
import { DomainsClient } from '../../../../components/pages/settings/domains/domains-client';

export const metadata: Metadata = {
  title: 'Domains | Settings',
  description: 'Manage verified domains for sending and tracking.',
};

export default async function DomainsPage() {
  const [domainsResponse, providersResponse] = await Promise.all([
    getDomains().catch(() => ({ success: false, data: [] })),
    getEmailProviders({ status: 'ACTIVE', limit: 100 }).catch(() => ({
      success: false,
      data: { items: [], total: 0, page: 1, limit: 100, totalPages: 1 },
    })),
  ]);

  return (
    <DomainsClient
      initialDomains={domainsResponse.data || []}
      providers={providersResponse.data?.items || []}
    />
  );
}
