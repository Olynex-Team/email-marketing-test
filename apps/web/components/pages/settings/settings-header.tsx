"use client";

import { usePathname } from "next/navigation";

export function SettingsHeader() {
  const pathname = usePathname();

  let title = "Settings & Preferences";
  let description =
    "Manage your account details, organization profile, branding, defaults, and platform policies.";

  if (pathname.startsWith("/settings/domains")) {
    title = "Domains";
    description = "Manage verified domains for sending and tracking.";
  } else if (pathname.startsWith("/settings/email-providers")) {
    title = "Email Infrastructure";
    description =
      "Connect and configure email transport infrastructure (AWS SES, Custom SMTP).";
  } else if (pathname.startsWith("/settings/sender-identities")) {
    title = "Sender Identities";
    description =
      "Manage verified From and Reply-To email identities for campaigns.";
  } else if (pathname.startsWith("/settings/api-keys")) {
    title = "API Keys & Access";
    description =
      "Manage REST API keys, permissions, and security tokens for Public API v1.";
  } else if (pathname.startsWith("/settings/webhooks")) {
    title = "Webhooks";
    description =
      "Configure outbound webhooks to receive real-time event notifications.";
  }

  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        {title}
      </h1>
      <p className="text-muted-foreground mt-1 text-base">{description}</p>
    </div>
  );
}
