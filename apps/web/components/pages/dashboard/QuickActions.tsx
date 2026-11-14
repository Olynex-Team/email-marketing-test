import React from "react";
import Link from "next/link";
import { UserPlus, PlusCircle, LayoutTemplate } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button variant="outline" className="w-full justify-start" asChild>
          <Link href="/audience/contacts/import">
            <UserPlus className="mr-2 h-4 w-4" />
            Import Contacts
          </Link>
        </Button>
        <Button variant="outline" className="w-full justify-start" asChild>
          <Link href="/campaigns">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Campaign
          </Link>
        </Button>
        <Button variant="outline" className="w-full justify-start" asChild>
          <Link href="/templates">
            <LayoutTemplate className="mr-2 h-4 w-4" />
            Create Template
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
