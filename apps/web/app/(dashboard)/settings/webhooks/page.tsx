import { Metadata } from 'next';
import { getWebhooks } from '../../../../lib/actions/webhooks';
import { WebhooksClient } from '../../../../components/pages/settings/webhooks/webhooks-client';

export const metadata: Metadata = {
  title: 'Webhooks | Settings',
  description: 'Manage outbound webhooks for real-time event notifications.',
};

export default async function WebhooksPage() {
  let webhooks: import('../../../../lib/actions/webhooks').WebhookEndpoint[] =
    [];
  try {
    webhooks = await getWebhooks();
  } catch (error) {
    console.error('Failed to load webhooks:', error);
  }

  return <WebhooksClient initialWebhooks={webhooks} />;
}
