import React from "react";
import { Users, List, Megaphone, Send } from "lucide-react";
import { Card, CardContent } from "@repo/ui/components/card";

interface SummaryData {
  totalContacts: number;
  totalLists: number;
  totalCampaigns: number;
  emailsSent: number;
}

export function SummaryCards({ data }: { data: SummaryData }) {
  const items = [
    {
      label: "Total Contacts",
      value: data.totalContacts.toLocaleString(),
      icon: Users,
    },
    {
      label: "Audience Lists",
      value: data.totalLists.toLocaleString(),
      icon: List,
    },
    {
      label: "Campaigns",
      value: data.totalCampaigns.toLocaleString(),
      icon: Megaphone,
    },
    {
      label: "Emails Sent",
      value: data.emailsSent.toLocaleString(),
      icon: Send,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} size="sm" className="transition-shadow hover:shadow-sm">
            <CardContent className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-primary/15 bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {item.value}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
