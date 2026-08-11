import React from 'react';
import { SettingsHeader } from '../../../components/pages/settings/settings-header';
import { SettingsNavTabs } from '../../../components/pages/settings/settings-nav-tabs';

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 sm:px-6">
      <SettingsHeader />
      <SettingsNavTabs />
      {children}
    </div>
  );
}
