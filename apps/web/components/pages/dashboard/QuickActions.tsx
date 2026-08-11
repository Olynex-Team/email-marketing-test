import React from "react";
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
        <Button variant="outline" className="w-full justify-start">
          <UserPlus className="mr-2 h-4 w-4" />
          Import Contacts
        </Button>
        <Button variant="outline" className="w-full justify-start">
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Campaign
        </Button>
        <Button variant="outline" className="w-full justify-start">
          <LayoutTemplate className="mr-2 h-4 w-4" />
          Create Template
        </Button>
      </CardContent>
    </Card>
  );
}
