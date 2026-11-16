"use client";

import * as React from "react";
import {
  Mail,
  LayoutDashboard,
  Users,
  FormInput,
  Megaphone,
  LayoutTemplate,
  Workflow,
  BarChart3,
  Settings,
  Globe,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@repo/ui/components/sidebar";

import { NavGroup, type NavSection } from "./nav-group";
import { NavUser } from "./nav-user";
import { WorkspaceSwitcher } from "./workspace-switcher";
import type { WorkspaceSummary } from "../../lib/actions/workspaces";

const navigationSections: NavSection[] = [
  {
    label: "Core",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "Campaigns", href: "/campaigns", icon: Megaphone },
      { name: "Automation", href: "/automation", icon: Workflow },
      { name: "Templates", href: "/templates", icon: LayoutTemplate },
      { name: "Reports", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Audience & Capture",
    items: [
      {
        name: "Audience",
        icon: Users,
        children: [
          { name: "Contacts", href: "/audience/contacts" },
          { name: "Lists", href: "/audience/lists" },
          { name: "Segments", href: "/audience/segments" },
          { name: "Tags", href: "/audience/tags" },
          { name: "Suppressions", href: "/audience/suppressions" },
        ],
      },
      { name: "Web Forms", href: "/forms", icon: FormInput },
      { name: "Landing Pages", href: "/landing-pages", icon: Globe },
      { name: "Transactional", href: "/transactional-history", icon: Mail },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        name: "Settings",
        icon: Settings,
        children: [
          {
            name: "Configuration",
            href: "/settings",
            exactMatch: true,
          },
          { name: "Domains", href: "/settings/domains" },
          { name: "Email Providers", href: "/settings/email-providers" },
          { name: "Sender Identities", href: "/settings/sender-identities" },
          { name: "API Keys", href: "/settings/api-keys" },
          { name: "Webhooks", href: "/settings/webhooks" },
          { name: "Team & Members", href: "/settings/team" },
          { name: "Billing & Plan", href: "/settings/billing" },
        ],
      },
    ],
  },
];

export function AppSidebar({
  user,
  workspaces = [],
  activeWorkspaceId,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; avatar?: string } | null;
  workspaces?: WorkspaceSummary[];
  activeWorkspaceId?: string;
}) {
  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <WorkspaceSwitcher
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
        />
      </SidebarHeader>
      <SidebarContent>
        {navigationSections.map((section) => (
          <NavGroup
            key={section.label}
            label={section.label}
            items={section.items}
          />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
