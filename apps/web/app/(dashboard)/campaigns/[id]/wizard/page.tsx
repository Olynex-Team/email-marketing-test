import React from 'react';
import { notFound } from 'next/navigation';
import { serverFetch } from '../../../../../lib/api/server';
import { CampaignWizard } from './components/campaign-wizard';
import type { Campaign } from '../../types';

export const metadata = {
  title: 'Campaign Wizard | Olynex',
  description: 'Step-by-step email campaign configuration wizard.',
};

export default async function CampaignWizardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let campaign: Campaign | null = null;

  try {
    campaign = await serverFetch<Campaign>(`/campaigns/${id}`, {
      cache: 'no-store',
    });
  } catch {
    notFound();
  }

  if (!campaign) notFound();

  return <CampaignWizard campaign={campaign} />;
}
