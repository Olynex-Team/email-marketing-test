'use client';

import React, { useEffect, useState } from 'react';
import { SummaryCards } from '../../../components/dashboard/SummaryCards';
import { QuickActions } from '../../../components/dashboard/QuickActions';
import { RecentCampaigns } from '../../../components/dashboard/RecentCampaigns';
import { RecentContacts } from '../../../components/dashboard/RecentContacts';
import { apiFetch } from '../../../lib/api';
import { Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [summaryData, campaignsData, contactsData] = await Promise.all([
          apiFetch('/dashboard/summary'),
          apiFetch('/dashboard/recent-campaigns'),
          apiFetch('/dashboard/recent-contacts'),
        ]);
        
        setSummary(summaryData);
        setCampaigns(campaignsData);
        setContacts(contactsData);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-muted-foreground">
        <Loader2 className="mb-4 h-8 w-8 animate-spin text-primary" />
        <p>Loading overview...</p>
      </div>
    );
  }

  if (error) {
    return <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {summary && <SummaryCards data={summary} />}
      
      <div className="grid gap-6 md:grid-cols-[1fr_250px] lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-6 overflow-hidden">
          <RecentCampaigns campaigns={campaigns} />
          <RecentContacts contacts={contacts} />
        </div>
        <div className="flex flex-col gap-6">
          <QuickActions />
        </div>
      </div>
    </div>
  );
}
