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
  PenTool,
  Workflow,
  BarChart3,
  Inbox,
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
  { name: "Email Editor", href: "/editor", icon: PenTool },
  { name: "Automation", href: "/automation", icon: Workflow },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Inbox Tracker", href: "/inbox-tracker", icon: Inbox },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; avatar?: string } | null;
}) {
  const { state } = useSidebar();

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Mail className="size-4" />
                </div>
                {state === "expanded" && (
                  <div className="grid flex-1 text-left text-base leading-tight">
                    <span className="truncate font-semibold text-sidebar-foreground">
                      Olynex
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      Email Marketing
                    </span>
                  </div>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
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
