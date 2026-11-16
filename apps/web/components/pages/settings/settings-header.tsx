"use client";

import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";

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
  } else if (pathname.startsWith("/settings/team")) {
    title = "Team & Members";
    description =
      "Manage your workspace team members, roles, and invitations.";
  } else if (pathname.startsWith("/settings/billing")) {
    title = "Billing & Plan";
    description =
      "Manage your current plan, view usage quotas, and update payment methods.";
  }

  return <PageHeader title={title} description={description} />;
}
