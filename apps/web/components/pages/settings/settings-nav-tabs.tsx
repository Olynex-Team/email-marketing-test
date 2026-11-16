"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@repo/ui/lib/utils";
import {
  Settings,
  Server,
  UserCheck,
  Key,
  Globe,
  Webhook,
  Users,
  CreditCard,
} from "lucide-react";

export function SettingsNavTabs() {
  const pathname = usePathname();

  const tabs = [
    {
      name: "General & Configuration",
      href: "/settings",
      icon: Settings,
      active: pathname === "/settings",
    },
    {
      name: "Domains",
      href: "/settings/domains",
      icon: Globe,
      active: pathname.startsWith("/settings/domains"),
    },
    {
      name: "Email Providers",
      href: "/settings/email-providers",
      icon: Server,
      active: pathname.startsWith("/settings/email-providers"),
    },
    {
      name: "Sender Identities",
      href: "/settings/sender-identities",
      icon: UserCheck,
      active: pathname.startsWith("/settings/sender-identities"),
    },
    {
      name: "API Keys & Access",
      href: "/settings/api-keys",
      icon: Key,
      active: pathname.startsWith("/settings/api-keys"),
    },
    {
      name: "Webhooks",
      href: "/settings/webhooks",
      icon: Webhook,
      active: pathname.startsWith("/settings/webhooks"),
    },
    {
      name: "Team & Members",
      href: "/settings/team",
      icon: Users,
      active: pathname.startsWith("/settings/team"),
    },
    {
      name: "Billing & Plan",
      href: "/settings/billing",
      icon: CreditCard,
      active: pathname.startsWith("/settings/billing"),
    },
  ];

  return (
    <nav
      aria-label="Settings navigation"
      className="flex border-b border-border overflow-x-auto"
    >
      <div className="flex flex-wrap gap-x-1 gap-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap",
                tab.active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {tab.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
