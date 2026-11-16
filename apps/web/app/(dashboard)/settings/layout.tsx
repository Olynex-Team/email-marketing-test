import React from "react";
import { SettingsHeader } from "../../../components/pages/settings/settings-header";
import { SettingsNavTabs } from "../../../components/pages/settings/settings-nav-tabs";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      <div className="space-y-4">
        <SettingsHeader />
        <SettingsNavTabs />
      </div>
      {children}
    </div>
  );
}
