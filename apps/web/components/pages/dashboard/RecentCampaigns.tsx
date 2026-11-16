import React from "react";
import Link from "next/link";
import { EmptyState } from "../../ui/EmptyState";
import { StatusBadge } from "../../ui/StatusBadge";
import { ArrowRight, Megaphone } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Button } from "@repo/ui/components/button";

interface Campaign {
  id: string;
  name: string;
  status: string;
  sentAt: string | null;
}

export function RecentCampaigns({ campaigns }: { campaigns: Campaign[] }) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div>
          <CardTitle>Recent Campaigns</CardTitle>
          <CardDescription>Latest broadcast runs and drafts</CardDescription>
        </div>
        {campaigns.length > 0 && (
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/campaigns">
                View all
                <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {campaigns.length === 0 ? (
          <EmptyState
            compact
            icon={Megaphone}
            title="No campaigns yet"
            description="Create your first email campaign to start reaching your audience."
            actionText="Create Campaign"
            actionHref="/campaigns?action=new"
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sent At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign) => (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium text-foreground">
                      <Link
                        href={`/campaigns/${campaign.id}`}
                        className="hover:text-primary hover:underline transition-colors"
                      >
                        {campaign.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={campaign.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {campaign.sentAt
                        ? new Date(campaign.sentAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="xs" asChild>
                        <Link href={`/campaigns/${campaign.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
