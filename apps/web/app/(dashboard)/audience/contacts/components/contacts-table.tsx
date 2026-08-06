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
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Plus,
  MoreHorizontal,
  FileEdit,
  Trash2,
  Eye,
  Download,
  Upload,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@repo/ui/components/dropdown-menu';
import {
  deleteContact,
  bulkDeleteContacts,
  exportContacts,
} from '../../../../../lib/actions/contacts';
import { EmptyState } from '../../../../../components/ui/EmptyState';
import { ExportProgressModal } from './export-progress-modal';

import type { Contact, ContactsMeta } from '../types';

export function ContactsTable({
  contacts,
  meta,
}: {
  contacts: Contact[];
  meta: ContactsMeta;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Export state
  const [exportJobId, setExportJobId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportTitle, setExportTitle] = useState('Export Contacts');
  const [isExporting, setIsExporting] = useState(false);

  const toggleAll = () => {
    if (selectedIds.size === contacts.length && contacts.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map(c => c.id)));
    }
  };

  const toggleOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleExportAll = async () => {
    try {
      setIsExporting(true);
      const res = await exportContacts();
      if (res.success && res.jobId) {
        setExportJobId(res.jobId);
        setExportTitle('Export All Contacts');
        setIsExportModalOpen(true);
      } else {
        alert(res.error || 'Failed to start export');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSelected = async () => {
    if (selectedIds.size === 0) return;
    try {
      setIsExporting(true);
      const res = await exportContacts(Array.from(selectedIds));
      if (res.success && res.jobId) {
        setExportJobId(res.jobId);
        setExportTitle(
          `Export ${selectedIds.size} Selected Contact${selectedIds.size === 1 ? '' : 's'}`,
        );
        setIsExportModalOpen(true);
      } else {
        alert(res.error || 'Failed to start export');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (
      confirm(`Are you sure you want to delete ${selectedIds.size} contacts?`)
    ) {
      const res = await bulkDeleteContacts(Array.from(selectedIds));
      if (res.success) {
        alert(`${res.count} contacts deleted successfully`);
        setSelectedIds(new Set());
      } else {
        alert(res.error);
      }
    }
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      const current = new URLSearchParams(searchParams.toString());
      if (search) {
        current.set('search', search);
        current.set('page', '1'); // reset page on search
      } else {
        current.delete('search');
      }
      const searchStr = current.toString();
      const newUrl = `/audience/contacts${searchStr ? `?${searchStr}` : ''}`;
      const currentUrl = `/audience/contacts${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
      // Only push if the URL actually changed to avoid loops
      if (newUrl !== currentUrl) {
        router.push(newUrl);
      }
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handlePageChange = (newPage: number) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()));
    current.set('page', newPage.toString());
    router.push(`/audience/contacts?${current.toString()}`);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this contact?')) {
      const res = await deleteContact(id);
      if (res.success) {
        alert('Contact deleted successfully');
      } else {
        alert(res.error);
      }
    }
  };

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
    <div className="space-y-4">
      {exportJobId && (
        <ExportProgressModal
          jobId={exportJobId}
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          title={exportTitle}
        />
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search contacts..."
              className="pl-8"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <Button
                variant="outline"
                onClick={handleExportSelected}
                disabled={isExporting}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Selected ({selectedIds.size})
              </Button>
              <Button variant="destructive" onClick={handleBulkDelete}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete ({selectedIds.size})
              </Button>
            </>
          )}
          <Button
            variant="outline"
            onClick={handleExportAll}
            disabled={isExporting || contacts.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            Export All
          </Button>
          <Button asChild variant="outline">
            <Link href="/audience/contacts/import">
              <Upload className="mr-2 h-4 w-4" />
              Import CSV
            </Link>
          </Button>
          <Button asChild>
            <Link href="/audience/contacts/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Contact
            </Link>
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300"
                  checked={
                    selectedIds.size === contacts.length && contacts.length > 0
                  }
                  onChange={toggleAll}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-48 text-center">
                  <EmptyState
                    title="No contacts found"
                    description={
                      search
                        ? 'Try adjusting your search query.'
                        : "You haven't added any contacts yet."
                    }
                    icon={Search}
                  />
                </TableCell>
              </TableRow>
            ) : (
              contacts.map(contact => (
                <TableRow key={contact.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300"
                      checked={selectedIds.has(contact.id)}
                      onChange={() => toggleOne(contact.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    {contact.firstName || contact.lastName
                      ? `${contact.firstName || ''} ${contact.lastName || ''}`.trim()
                      : '—'}
                  </TableCell>
                  <TableCell>{contact.email}</TableCell>
                  <TableCell>{contact.company || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        getStatusColor(contact.status) as
                          | 'default'
                          | 'secondary'
                          | 'destructive'
                          | 'outline'
                      }
                    >
                      {contact.status.toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(contact.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/audience/contacts/${contact.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/audience/contacts/${contact.id}/edit`}>
                            <FileEdit className="mr-2 h-4 w-4" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => handleDelete(contact.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-base text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1} to{' '}
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}{' '}
            contacts
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => handlePageChange(meta.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => handlePageChange(meta.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
