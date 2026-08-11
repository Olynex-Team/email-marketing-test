"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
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
  ChevronDown,
  Mail,
} from "lucide-react";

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
  { name: "Campaigns", href: "/campaigns", icon: Megaphone },
  { name: "Templates", href: "/templates", icon: LayoutTemplate },
  { name: "Email Editor", href: "/editor", icon: PenTool },
  { name: "Automation", href: "/automation", icon: Workflow },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Inbox Tracker", href: "/inbox-tracker", icon: Inbox },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r bg-background sm:flex">
      <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold"
        >
          <Mail className="h-6 w-6 text-primary" />
          <span className="text-xl">Olynex</span>
        </Link>
      </div>
      <div className="flex-1 overflow-auto py-2">
        <nav className="grid items-start px-2 text-base font-medium lg:px-4 space-y-1">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.children &&
                item.children.some((child) => pathname === child.href));

            if (item.children) {
              return (
                <div key={item.name} className="flex flex-col space-y-1">
                  <div
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary cursor-pointer ${isActive ? "bg-muted text-primary" : ""}`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span className="flex-1">{item.name}</span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </div>
                  <div className="ml-4 flex flex-col space-y-1 border-l pl-2">
                    {item.children.map((child) => (
                      <Link
                        key={child.name}
                        href={child.href}
                        className={`block rounded-md px-3 py-1.5 text-base transition-all hover:text-primary ${pathname === child.href ? "bg-muted/50 text-primary font-medium" : "text-muted-foreground"}`}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary ${pathname === item.href ? "bg-muted text-primary" : "text-muted-foreground"}`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
