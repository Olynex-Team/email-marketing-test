import React from "react";
import Link from "next/link";
import { EmptyState } from "../../ui/EmptyState";
import { ArrowRight, Users } from "lucide-react";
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

interface Contact {
  id: string;
  name: string;
  email: string;
  dateAdded: string;
}

export function RecentContacts({ contacts }: { contacts: Contact[] }) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div>
          <CardTitle>Recent Contacts</CardTitle>
          <CardDescription>Newest subscribers in your workspace</CardDescription>
        </div>
        {contacts.length > 0 && (
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/audience/contacts">
                View all
                <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {contacts.length === 0 ? (
          <EmptyState
            compact
            icon={Users}
            title="No contacts found"
            description="Import or manually add contacts to build your audience."
            actionText="Import Contacts"
            actionHref="/audience/contacts/import"
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Date Added</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell className="font-medium text-foreground">
                      <Link
                        href={`/audience/contacts/${contact.id}`}
                        className="hover:text-primary hover:underline transition-colors"
                      >
                        {contact.name || contact.email.split("@")[0]}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {contact.email}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {new Date(contact.dateAdded).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="xs" asChild>
                        <Link href={`/audience/contacts/${contact.id}`}>
                          View
                        </Link>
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
