"use client";

import * as React from "react";
import Link from "next/link";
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@repo/ui/components/sidebar";

import { NavGroup } from "./nav-group";
import { NavUser } from "./nav-user";

import { WorkspaceSwitcher } from "./workspace-switcher";
import type { WorkspaceSummary } from "../../lib/actions/workspaces";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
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
  { name: "Campaigns", href: "/campaigns", icon: Megaphone },
  {
    name: "Transactional",
    icon: Mail,
    children: [
      { name: "History", href: "/transactional-history" },
    ],
  },
  { name: "Templates", href: "/templates", icon: LayoutTemplate },
  { name: "Automation", href: "/automation", icon: Workflow },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  {
    name: "Settings",
    icon: Settings,
    children: [
      { name: "Configuration", href: "/settings" },
      { name: "Team & Members", href: "/settings/team" },
      { name: "Billing & Plan", href: "/settings/billing" },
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
  const { state } = useSidebar();

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <WorkspaceSwitcher
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
        />
      </SidebarHeader>
      <SidebarContent>
        <NavGroup items={navigation} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
