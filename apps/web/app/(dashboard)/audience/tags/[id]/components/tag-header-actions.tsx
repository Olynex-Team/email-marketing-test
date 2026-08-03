'use client';

import React, { useState } from 'react';
import { Button } from '@repo/ui/components/button';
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
import { useRouter } from 'next/navigation';
import { FileEdit, Trash2, Archive, ArchiveRestore } from 'lucide-react';
import { deleteTag, updateTag } from '../../../../../../lib/actions/tags';
import { TagDialog } from '../../components/tag-dialog';
import type { Tag } from '../../types';

interface TagHeaderActionsProps {
  tag: Tag;
}

export function TagHeaderActions({ tag }: TagHeaderActionsProps) {
  const router = useRouter();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleToggleArchive = async () => {
    const nextStatus = tag.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    try {
      setIsUpdatingStatus(true);
      const res = await updateTag(tag.id, { status: nextStatus });
      if (!res.success) {
        toast.error(res.error || 'Failed to update tag status');
      } else {
        toast.success(
          `Tag ${nextStatus === 'ARCHIVED' ? 'archived' : 'activated'} successfully`,
        );
        router.refresh();
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update tag status',
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      setIsDeleting(true);
      const res = await deleteTag(tag.id);
      if (!res.success) {
        toast.error(res.error || 'Failed to delete tag');
        setIsDeleting(false);
      } else {
        toast.success(`Tag "${tag.name}" deleted successfully`);
        router.push('/audience/tags');
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete tag',
      );
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Archive / Activate Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleToggleArchive}
        disabled={isUpdatingStatus || isDeleting}
        className="gap-1.5"
      >
        {tag.status === 'ACTIVE' ? (
          <>
            <Archive className="h-4 w-4" />
            Archive
          </>
        ) : (
          <>
            <ArchiveRestore className="h-4 w-4" />
            Activate
          </>
        )}
      </Button>

      {/* Edit Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsEditDialogOpen(true)}
        disabled={isDeleting}
        className="gap-1.5"
      >
        <FileEdit className="h-4 w-4" />
        Edit Tag
      </Button>

      {/* Delete Button */}
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setIsDeleteDialogOpen(true)}
        disabled={isDeleting}
        className="gap-1.5"
      >
        <Trash2 className="h-4 w-4" />
        Delete
      </Button>

      {/* Edit Tag Dialog */}
      <TagDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSuccess={() => router.refresh()}
        tag={tag}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{tag.name}&quot;? This action cannot be
              undone. The contacts will remain in your audience, but will no longer have this tag.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Tag'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
