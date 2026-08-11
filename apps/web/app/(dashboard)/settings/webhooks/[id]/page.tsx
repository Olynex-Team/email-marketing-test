import { Metadata } from 'next';
import {
  getWebhookById,
  listWebhookDeliveries,
} from '../../../../../lib/actions/webhooks';

import { notFound } from 'next/navigation';
import { WebhookDeliveriesClient } from '@/components/pages/settings/webhooks/webhook-deliveries-client';

export const metadata: Metadata = {
  title: 'Webhook Deliveries | Settings',
  description: 'View delivery logs for your outbound webhook.',
};

export default async function WebhookDeliveriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;

  const id = resolvedParams.id;
  const page = Number(resolvedSearchParams.page) || 1;
  const limit = Number(resolvedSearchParams.limit) || 10;

  try {
    const [webhook, deliveries] = await Promise.all([
      getWebhookById(id),
      listWebhookDeliveries(id, page, limit),
    ]);

    if (!webhook || (webhook as any).statusCode === 404) {
      notFound();
    }

    return (
      <WebhookDeliveriesClient
        webhook={webhook as any}
        initialDeliveries={deliveries as any}
      />
    );
  } catch (error) {
    console.error('Failed to load webhook deliveries:', error);
    notFound();
  }
}
