import React from "react";
import Link from "next/link";
import {
  UserPlus,
  PlusCircle,
  LayoutTemplate,
  BarChart3,
  ChevronRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";

const actions = [
  {
    href: "/campaigns?action=new",
    label: "Create Campaign",
    hint: "Draft and schedule a broadcast",
    icon: PlusCircle,
  },
  {
    href: "/audience/contacts/import",
    label: "Import Contacts",
    hint: "Upload CSV or bulk import records",
    icon: UserPlus,
  },
  {
    href: "/templates",
    label: "Design Template",
    hint: "Build reusable email layouts",
    icon: LayoutTemplate,
  },
  {
    href: "/reports",
    label: "Analytics & Reports",
    hint: "Review opens, clicks, and bounces",
    icon: BarChart3,
  },
];

export function QuickActions() {
  return (
    <Card className="h-fit">
      <CardHeader className="border-b">
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Common workspace workflows</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3 py-2.5 transition-colors hover:border-primary/30 hover:bg-accent"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors group-hover:border-primary/25 group-hover:text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-medium text-foreground">
                    {item.label}
                  </div>
                  <div className="truncate text-sm text-muted-foreground">
                    {item.hint}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
