'use client';

import React, { useState, useTransition, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Badge } from '@repo/ui/components/badge';
import {
  Search,
  Users,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
} from 'lucide-react';
import { EmptyState } from '../../../../../../components/ui/EmptyState';
import type { SegmentContact } from '../../types';

interface SegmentContactsTabProps {
  contacts: SegmentContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function SegmentContactsTab({
  contacts,
  meta,
}: SegmentContactsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const currentSearch = searchParams.get('search') || '';
  const [searchValue, setSearchValue] = useState(currentSearch);

  // Sync search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== currentSearch) {
        const params = new URLSearchParams(searchParams.toString());
        if (searchValue) {
          params.set('search', searchValue);
        } else {
          params.delete('search');
        }
        params.delete('page');
        startTransition(() => {
          router.push(`${pathname}?${params.toString()}`);
        });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchValue, currentSearch, pathname, router, searchParams]);

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Search Bar & Auto-membership note */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search matching contacts..."
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            className="pl-9 h-9 text-base"
          />
        </div>

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-md border">
          <Info className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>
            Membership is calculated dynamically based on segment rules.
          </span>
        </div>
      </div>

      {/* Contacts Table */}
      <div className="rounded-md border bg-card overflow-hidden">
        {contacts.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={
                searchValue
                  ? 'No matching contacts found'
                  : 'No contacts currently match this segment'
              }
              description={
                searchValue
                  ? 'Try searching with a different email, name, or company.'
                  : 'As contacts in your audience match the defined rules, they will automatically appear here.'
              }
              icon={Users}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[280px]">Contact</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tags & Lists</TableHead>
                <TableHead>Added On</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map(contact => {
                const fullName = [contact.firstName, contact.lastName]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <TableRow key={contact.id} className="hover:bg-muted/40">
                    <TableCell>
                      <div className="flex flex-col">
                        <Link
                          href={`/audience/contacts/${contact.id}`}
                          className="font-medium text-foreground hover:text-primary hover:underline transition-colors"
                        >
                          {contact.email}
                        </Link>
                        {fullName && (
                          <span className="text-sm text-muted-foreground">
                            {fullName}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-base text-muted-foreground">
                      {contact.company || '—'}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          contact.status === 'SUBSCRIBED'
                            ? 'default'
                            : contact.status === 'UNSUBSCRIBED'
                              ? 'secondary'
                              : 'destructive'
                        }
                        className="text-[11px]"
                      >
                        {contact.status}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                        {contact.tags?.map(
                          ({
                            tag,
                          }: {
                            tag: { id: string; name: string; color: string };
                          }) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border"
                              style={{
                                backgroundColor: `${tag.color}15`,
                                borderColor: `${tag.color}30`,
                                color: tag.color,
                              }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: tag.color }}
                              />
                              {tag.name}
                            </span>
                          ),
                        )}
                        {contact.lists?.map(
                          ({
                            list,
                          }: {
                            list: { id: string; name: string };
                          }) => (
                            <Badge
                              key={list.id}
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 font-normal"
                            >
                              {list.name}
                            </Badge>
                          ),
                        )}
                        {(!contact.tags || contact.tags.length === 0) &&
                          (!contact.lists || contact.lists.length === 0) && (
                            <span className="text-sm text-muted-foreground">
                              —
                            </span>
                          )}
                      </div>
                    </TableCell>

                    <TableCell className="text-base text-muted-foreground">
                      {new Date(contact.createdAt).toLocaleDateString(
                        undefined,
                        {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        },
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        className="h-8 w-8 text-muted-foreground"
                      >
                        <Link
                          href={`/audience/contacts/${contact.id}`}
                          title="View Contact Details"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination Bar */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 pt-2">
          <p className="text-sm text-muted-foreground">
            Showing Page {meta.page} of {meta.totalPages} ({meta.total} total
            matching contacts)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm gap-1"
              disabled={meta.page <= 1}
              onClick={() => handlePageChange(meta.page - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-sm gap-1"
              disabled={meta.page >= meta.totalPages}
              onClick={() => handlePageChange(meta.page + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
