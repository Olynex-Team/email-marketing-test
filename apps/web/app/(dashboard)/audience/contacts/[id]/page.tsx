import React from 'react';
import { serverFetch } from '../../../../../lib/api/server';
import type { Contact } from '../types';
import { notFound } from 'next/navigation';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import Link from 'next/link';
import { FileEdit, ArrowLeft } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { Separator } from '@repo/ui/components/separator';

export const metadata = {
  title: 'Contact Details | Olynex',
};

export default async function ContactDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let contact;
  try {
    contact = await serverFetch<Contact>(`/contacts/${id}`, {
      tags: [`contact-${id}`],
    });
  } catch {
    notFound();
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUBSCRIBED':
        return 'default';
      case 'UNSUBSCRIBED':
        return 'secondary';
      case 'BOUNCED':
      case 'COMPLAINED':
        return 'destructive';
      case 'PENDING':
        return 'outline';
      default:
        return 'default';
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/audience/contacts">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">
            {contact.firstName || contact.lastName
              ? `${contact.firstName || ''} ${contact.lastName || ''}`.trim()
              : contact.email}
          </h1>
          <p className="text-muted-foreground">{contact.email}</p>
        </div>
        <Button asChild>
          <Link href={`/audience/contacts/${contact.id}/edit`}>
            <FileEdit className="mr-2 h-4 w-4" />
            Edit
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-base font-medium text-muted-foreground">
                Email
              </div>
              <div className="col-span-2 text-base">{contact.email}</div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="text-base font-medium text-muted-foreground">
                First Name
              </div>
              <div className="col-span-2 text-base">
                {contact.firstName || '—'}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="text-base font-medium text-muted-foreground">
                Last Name
              </div>
              <div className="col-span-2 text-base">
                {contact.lastName || '—'}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="text-base font-medium text-muted-foreground">
                Phone
              </div>
              <div className="col-span-2 text-base">{contact.phone || '—'}</div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4">
              <div className="text-base font-medium text-muted-foreground">
                Company
              </div>
              <div className="col-span-2 text-base">
                {contact.company || '—'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-base font-medium text-muted-foreground">
                Status
              </div>
              <div className="col-span-2 text-base">
                <Badge
                  variant={
                    getStatusColor(contact.status as string) as
                      | 'default'
                      | 'secondary'
                      | 'destructive'
                      | 'outline'
                  }
                >
                  {contact.status as string}
                </Badge>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-base font-medium text-muted-foreground">
                Created Date
              </div>
              <div className="col-span-2 text-base">
                {new Date(contact.createdAt).toLocaleDateString()} at{' '}
                {new Date(contact.createdAt).toLocaleTimeString()}
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-base font-medium text-muted-foreground">
                Last Updated
              </div>
              <div className="col-span-2 text-base">
                {new Date(contact.updatedAt).toLocaleDateString()} at{' '}
                {new Date(contact.updatedAt).toLocaleTimeString()}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
