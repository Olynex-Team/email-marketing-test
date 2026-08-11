import { Metadata } from 'next';
import { getWebhooks } from '../../../../lib/actions/webhooks';
import { SettingsNavTabs } from '../components/settings-nav-tabs';
import { WebhooksClient } from './components/webhooks-client';

export const metadata: Metadata = {
  title: 'Webhooks | Settings',
  description: 'Manage outbound webhooks for real-time event notifications.',
};

export default async function WebhooksPage() {
  let webhooks: import('../../../../lib/actions/webhooks').WebhookEndpoint[] = [];
  try {
    webhooks = await getWebhooks();
  } catch (error) {
    console.error('Failed to load webhooks:', error);
  }

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account configuration, delivery providers, sender identities, API credentials, and Webhooks.
        </p>
      </div>

      <SettingsNavTabs />

      <WebhooksClient initialWebhooks={webhooks} />
    </div>
  );
}
