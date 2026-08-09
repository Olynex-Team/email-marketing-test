'use client';

import React, { useState, useEffect } from 'react';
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
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, UserPlus, Trash2, Users } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@repo/ui/components/alert-dialog';
import { toast } from '@repo/ui/hooks/use-toast';
import { removeContactFromList } from '../../../../../../lib/actions/lists';
import { EmptyState } from '../../../../../../components/ui/EmptyState';
import { AddContactsDrawer } from './add-contacts-drawer';
import type { ListContact } from '../../types';

interface ListContactsTabProps {
  listId: string;
  contacts: ListContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function ListContactsTab({
  listId,
  contacts,
  meta,
}: ListContactsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [removingContact, setRemovingContact] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      const current = searchParams.get('search') || '';
      if (search !== current) {
        const params = new URLSearchParams(searchParams.toString());
        if (search) {
          params.set('search', search);
          params.set('page', '1');
        } else {
          params.delete('search');
        }
        router.push(`${pathname}?${params.toString()}`);
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [search, router, pathname, searchParams]);

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleRemoveConfirm = async () => {
    if (!removingContact) return;

    try {
      setIsRemoving(true);
      const res = await removeContactFromList(listId, removingContact.id);
      if (!res.success) {
        toast.error(res.error || 'Failed to remove contact from list');
      } else {
        toast.success(`Removed ${removingContact.email} from list`);
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Failed to remove contact from list',
      );
    } finally {
      setIsRemoving(false);
      setRemovingContact(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Controls: Search & Primary Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search list contacts..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>

        <Button onClick={() => setIsDrawerOpen(true)} className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add Contacts
        </Button>
      </div>

      {/* Table Container */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[35%]">Email</TableHead>
              <TableHead className="w-[25%]">Name</TableHead>
              <TableHead className="w-[15%]">Status</TableHead>
              <TableHead className="w-[15%]">Added Date</TableHead>
              <TableHead className="w-[10%] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <EmptyState
                    title={
                      search ? 'No contacts found' : 'No contacts in this list'
                    }
                    description={
                      search
                        ? 'No contacts in this list match your search query.'
                        : 'Add subscribers from your audience to start sending targeted campaigns.'
                    }
                    icon={Users}
                  />
                </TableCell>
              </TableRow>
            ) : (
              contacts.map(contact => {
                const fullName = [contact.firstName, contact.lastName]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <TableRow key={contact.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/audience/contacts/${contact.id}`}
                        className="text-foreground hover:underline font-semibold"
                      >
                        {contact.email}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-base">
                      {fullName || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          contact.status === 'SUBSCRIBED'
                            ? 'default'
                            : 'secondary'
                        }
                      >
                        {contact.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-base">
                      {contact.addedAt
                        ? new Date(contact.addedAt).toLocaleDateString(
                            undefined,
                            {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            },
                          )
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setRemovingContact({
                            id: contact.id,
                            email: contact.email,
                          })
                        }
                        disabled={
                          isRemoving && removingContact?.id === contact.id
                        }
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-base text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{' '}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{' '}
            contacts
          </p>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(meta.page - 1)}
              disabled={meta.page <= 1}
            >
              Previous
            </Button>
            <span className="text-base font-medium">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(meta.page + 1)}
              disabled={meta.page >= meta.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Add Contacts Drawer */}
      <AddContactsDrawer
        listId={listId}
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onSuccess={() => router.refresh()}
      />

      {/* Remove Contact Confirmation Alert Dialog */}
      <AlertDialog
        open={!!removingContact}
        onOpenChange={open => !open && setRemovingContact(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Contact</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove &quot;{removingContact?.email}
              &quot; from this list? The contact will remain in your global
              audience.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleRemoveConfirm}
              disabled={isRemoving}
            >
              {isRemoving ? 'Removing...' : 'Remove Contact'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
