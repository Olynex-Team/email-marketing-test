import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Users, Calendar, Activity } from 'lucide-react';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@repo/ui/components/card';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@repo/ui/components/tabs';
import { serverFetch } from '../../../../../lib/api/server';
import { EmptyState } from '../../../../../components/ui/EmptyState';
import { ListContactsTab } from '../../../../../components/pages/audience/lists/list-contacts-tab';
import { ListHeaderActions } from '../../../../../components/pages/audience/lists/list-header-actions';
import type { ListT, ListContactsResponseT } from '../../../../../types/lists';

export const metadata = {
  title: 'List Details | Olynex',
};

export default async function ListDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = (resolvedSearchParams.search as string) || '';

  let list: ListT | null = null;
  let contactsRes: ListContactsResponseT = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const [listData, contactsData] = await Promise.all([
      serverFetch<ListT>(`/lists/${id}`, { cache: 'no-store' }),
      serverFetch<ListContactsResponseT>(
        `/lists/${id}/contacts?page=${page}&search=${encodeURIComponent(search)}`,
        { cache: 'no-store' },
      ),
    ]);

    list = listData;
    contactsRes = contactsData;
  } catch {
    notFound();
  }

  if (!list) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl">
      {/* Back button & Breadcrumb */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1 -ml-2 text-muted-foreground"
        >
          <Link href="/audience/lists">
            <ChevronLeft className="h-4 w-4" />
            Back to Lists
          </Link>
        </Button>
      </div>

      {/* List Header Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <CardTitle className="text-2xl font-bold tracking-tight">
                {list.name}
              </CardTitle>
              <Badge
                variant={list.status === 'ACTIVE' ? 'default' : 'secondary'}
              >
                {list.status}
              </Badge>
            </div>
            {list.description && (
              <CardDescription className="text-base mt-1 max-w-2xl">
                {list.description}
              </CardDescription>
            )}
          </div>

          <ListHeaderActions list={list} />
        </CardHeader>

        <CardContent className="pt-0">
          <div className="flex flex-wrap items-center gap-6 text-base text-muted-foreground border-t pt-4">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-foreground/70" />
              <span className="font-semibold text-foreground">
                {list._count?.contacts ?? contactsRes.meta.total}
              </span>
              <span>total contacts</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-foreground/70" />
              <span>
                Created on{' '}
                {new Date(list.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Section: Contacts & Activity (Future) */}
      <Tabs defaultValue="contacts" className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="contacts" className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span>Contacts</span>
            <span className="ml-1 rounded-full bg-muted-foreground/15 px-1.5 py-0.2 text-[11px] font-semibold">
              {contactsRes.meta.total}
            </span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-1.5">
            <Activity className="h-4 w-4" />
            <span>Activity</span>
            <Badge
              variant="outline"
              className="ml-0.5 text-[9px] uppercase px-1 py-0 font-normal"
            >
              Future
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="mt-4">
          <ListContactsTab
            listId={list.id}
            contacts={contactsRes.data || []}
            meta={
              contactsRes.meta || {
                total: 0,
                page: 1,
                limit: 10,
                totalPages: 1,
              }
            }
          />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card className="p-8 text-center">
            <EmptyState
              title="Activity Log (Future Milestone)"
              description="Subscriber activity, list opt-in history, and campaign engagement metrics for this list will be displayed here in a future release."
              icon={Activity}
            />
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
