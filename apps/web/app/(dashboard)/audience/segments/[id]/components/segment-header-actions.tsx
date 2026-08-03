'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { Pencil, Trash2, Archive, ArchiveRestore } from 'lucide-react';
import { SegmentDialog } from '../../components/segment-dialog';
import {
  deleteSegment,
  updateSegment,
} from '../../../../../../lib/actions/segments';
import type { Segment } from '../../types';

export function SegmentHeaderActions({ segment }: { segment: Segment }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteSegment(segment.id);
      if (res.success) {
        toast.success(`Segment "${segment.name}" deleted successfully`);
        router.push('/audience/segments');
      } else {
        toast.error(res.error || 'Failed to delete segment');
      }
    } catch {
      toast.error('An unexpected error occurred while deleting');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async () => {
    setIsUpdating(true);
    const newStatus = segment.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    try {
      const res = await updateSegment(segment.id, { status: newStatus });
      if (res.success) {
        toast.success(
          `Segment ${newStatus === 'ARCHIVED' ? 'archived' : 'reactivated'} successfully`,
        );
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to update status');
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs h-9"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit Rules
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs h-9"
          onClick={handleToggleStatus}
          disabled={isUpdating}
        >
          {segment.status === 'ACTIVE' ? (
            <>
              <Archive className="h-3.5 w-3.5 text-amber-500" />
              <span>Archive</span>
            </>
          ) : (
            <>
              <ArchiveRestore className="h-3.5 w-3.5 text-emerald-500" />
              <span>Reactivate</span>
            </>
          )}
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs h-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </div>

      {/* Edit Dialog */}
      <SegmentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        segment={segment}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Segment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the segment &ldquo;{segment.name}
              &rdquo;? All contacts in your audience will remain untouched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete Segment'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
