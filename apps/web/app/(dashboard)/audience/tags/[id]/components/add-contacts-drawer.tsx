'use client';

import React, { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@repo/ui/components/sheet';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Badge } from '@repo/ui/components/badge';
import { toast } from '@repo/ui/hooks/use-toast';
import { Search, UserPlus, Check, Loader2 } from 'lucide-react';
import {
  getAvailableContactsForTag,
  addContactsToTag,
} from '../../../../../../lib/actions/tags';

interface AvailableContact {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  company?: string | null;
  status: string;
}

interface AddContactsDrawerProps {
  tagId: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddContactsDrawer({
  tagId,
  isOpen,
  onOpenChange,
  onSuccess,
}: AddContactsDrawerProps) {
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState<AvailableContact[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = React.useCallback(
    async (searchQuery: string) => {
      try {
        setLoading(true);
        setError(null);
        const res = await getAvailableContactsForTag(
          tagId,
          searchQuery,
          1,
          100,
        );
        if (res.success && res.data) {
          setContacts(res.data);
        } else {
          setError(res.error || 'Failed to load available contacts');
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Failed to fetch contacts',
        );
      } finally {
        setLoading(false);
      }
    },
    [tagId],
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(new Set());
      setSearch('');
      void fetchContacts('');
    }
  }, [isOpen, fetchContacts]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      void fetchContacts(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, isOpen, fetchContacts]);

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === contacts.length && contacts.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map(c => c.id)));
    }
  };

  const handleAddContacts = async () => {
    if (selectedIds.size === 0) return;

    try {
      setSubmitting(true);
      setError(null);
      const res = await addContactsToTag(tagId, Array.from(selectedIds));

      if (!res.success) {
        setError(res.error || 'Failed to assign tag to contacts');
        toast.error(res.error || 'Failed to assign tag to contacts');
        return;
      }

      toast.success(
        `Added tag to ${selectedIds.size} contact${selectedIds.size === 1 ? '' : 's'}`,
      );
      onSuccess();
      onOpenChange(false);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'An error occurred while assigning tag';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col w-full sm:max-w-md p-6 h-full"
      >
        <SheetHeader className="gap-1 mb-4">
          <SheetTitle className="flex items-center gap-2 text-xl font-semibold">
            <UserPlus className="h-5 w-5 text-primary" />
            Add Contacts to Tag
          </SheetTitle>
          <SheetDescription>
            Select existing contacts from your audience to assign them this tag.
          </SheetDescription>
        </SheetHeader>

        {/* Search & Bulk Select Controls */}
        <div className="flex flex-col gap-3 pb-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search contacts by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {contacts.length} contact{contacts.length === 1 ? '' : 's'}{' '}
              available
            </span>
            {contacts.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-primary hover:underline font-medium"
              >
                {selectedIds.size === contacts.length
                  ? 'Deselect All'
                  : 'Select All'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="my-2 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Contacts Selection List */}
        <div className="flex-1 overflow-y-auto py-2 -mx-2 px-2 space-y-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-2 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-sm">Loading available contacts...</span>
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center p-4">
              <p className="text-base font-medium text-muted-foreground">
                {search
                  ? 'No matching contacts found.'
                  : 'All audience contacts already have this tag.'}
              </p>
            </div>
          ) : (
            contacts.map(contact => {
              const isSelected = selectedIds.has(contact.id);
              const fullName = [contact.firstName, contact.lastName]
                .filter(Boolean)
                .join(' ');

              return (
                <div
                  key={contact.id}
                  onClick={() => toggleSelect(contact.id)}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="text-base font-medium text-foreground truncate">
                      {contact.email}
                    </span>
                    {fullName && (
                      <span className="text-sm text-muted-foreground truncate">
                        {fullName}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant="outline"
                      className="text-[10px] uppercase tracking-wider font-normal"
                    >
                      {contact.status}
                    </Badge>
                    <div
                      className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/40'
                      }`}
                    >
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        <SheetFooter className="border-t pt-4 mt-auto">
          <div className="flex items-center justify-between w-full">
            <span className="text-sm text-muted-foreground">
              {selectedIds.size} contact{selectedIds.size === 1 ? '' : 's'}{' '}
              selected
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleAddContacts}
                disabled={submitting || selectedIds.size === 0}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Adding...
                  </>
                ) : (
                  `Add Selected (${selectedIds.size})`
                )}
              </Button>
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
