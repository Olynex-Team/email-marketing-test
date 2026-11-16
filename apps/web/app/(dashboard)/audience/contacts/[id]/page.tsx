import { serverFetch } from "../../../../../lib/api/server";
import { notFound } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import Link from "next/link";
import { FileEdit } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Separator } from "@repo/ui/components/separator";
import { PageHeader } from "../../../../../components/ui/PageHeader";
import { StatusBadge } from "../../../../../components/ui/StatusBadge";
import { ContactT } from "@/types/contacts";

export const metadata = {
  title: "Contact Details | Olynex",
};

export default async function ContactDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let contact;
  try {
    contact = await serverFetch<ContactT>(`/contacts/${id}`, {
      tags: [`contact-${id}`],
    });
  } catch {
    notFound();
  }

  const fullName = `${contact.firstName || ""} ${contact.lastName || ""}`.trim();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        backHref="/audience/contacts"
        backLabel="Back to Contacts"
        title={fullName || contact.email}
        description={fullName ? contact.email : "Subscriber profile and status"}
        badge={<StatusBadge status={contact.status as string} />}
        actions={
          <Button size="sm" asChild>
            <Link href={`/audience/contacts/${contact.id}/edit`}>
              <FileEdit className="size-4" />
              Edit Contact
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5 text-sm">
            <div className="grid grid-cols-3 gap-4">
              <div className="font-medium text-muted-foreground">Email</div>
              <div className="col-span-2 break-all font-mono text-sm text-foreground">
                {contact.email}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="font-medium text-muted-foreground">
                First Name
              </div>
              <div className="col-span-2 text-foreground">
                {contact.firstName || "—"}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="font-medium text-muted-foreground">Last Name</div>
              <div className="col-span-2 text-foreground">
                {contact.lastName || "—"}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="font-medium text-muted-foreground">Phone</div>
              <div className="col-span-2 text-foreground tabular-nums">
                {contact.phone || "—"}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="font-medium text-muted-foreground">Company</div>
              <div className="col-span-2 text-foreground">
                {contact.company || "—"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>Subscription Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5 text-sm">
            <div className="grid grid-cols-3 items-center gap-4">
              <div className="font-medium text-muted-foreground">Status</div>
              <div className="col-span-2">
                <StatusBadge status={contact.status as string} />
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 items-center gap-4">
              <div className="font-medium text-muted-foreground">Created</div>
              <div className="col-span-2 text-sm text-muted-foreground tabular-nums">
                {new Date(contact.createdAt).toLocaleString()}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 items-center gap-4">
              <div className="font-medium text-muted-foreground">
                Last Updated
              </div>
              <div className="col-span-2 text-sm text-muted-foreground tabular-nums">
                {new Date(contact.updatedAt).toLocaleString()}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
