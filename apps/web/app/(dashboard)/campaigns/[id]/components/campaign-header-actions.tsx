'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Edit2,
  Copy,
  Archive,
  Trash2,
  MoreHorizontal,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@repo/ui/components/dropdown-menu';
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
import {
  deleteCampaign,
  duplicateCampaign,
  archiveCampaign,
} from '../../../../../lib/actions/campaigns';
import { CampaignDialog } from '../../components/campaign-dialog';
import type { Campaign } from '../../types';

interface CampaignHeaderActionsProps {
  campaign: Campaign;
}

export function CampaignHeaderActions({ campaign }: CampaignHeaderActionsProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleDuplicate = async () => {
    setIsLoading(true);
    try {
      const res = await duplicateCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || 'Failed to duplicate campaign.');
        return;
      }
      toast.success(`Campaign duplicated as draft.`);
      if (res.data?.id) {
        router.push(`/campaigns/${res.data.id}`);
      } else {
        router.refresh();
      }
    } catch {
      toast.error('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleArchive = async () => {
    setIsLoading(true);
    try {
      const res = await archiveCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || 'Failed to archive campaign.');
        return;
      }
      toast.success(`Campaign archived.`);
      router.refresh();
    } catch {
      toast.error('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setIsLoading(true);
    try {
      const res = await deleteCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || 'Failed to delete campaign.');
        return;
      }
      toast.success(`Campaign deleted.`);
      router.push('/campaigns');
    } catch {
      toast.error('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Primary Action: Open Wizard */}
      <Button asChild size="sm" className="h-9 shadow-xs text-xs">
        <Link href={`/campaigns/${campaign.id}/wizard`}>
          <span>Open in Wizard</span>
          <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
        </Link>
      </Button>

      {/* Edit Details Action */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsEditOpen(true)}
        className="h-9 text-xs"
      >
        <Edit2 className="h-3.5 w-3.5 mr-1.5" />
        Edit Info
      </Button>

      {/* Dropdown Menu for Secondary Actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 text-muted-foreground hover:text-foreground"
            disabled={isLoading}
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Campaign Actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={handleDuplicate} className="cursor-pointer">
            <Copy className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
            Duplicate
          </DropdownMenuItem>
          {campaign.status !== 'ARCHIVED' && (
            <DropdownMenuItem onClick={handleArchive} className="cursor-pointer">
              <Archive className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
              Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setIsDeleteOpen(true)}
            className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Campaign Dialog */}
      <CampaignDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        campaign={campaign}
        onSuccess={() => {
          setIsEditOpen(false);
          router.refresh();
        }}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Campaign</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{campaign.name}&quot;?
              This will remove the campaign from your active list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                'Delete Campaign'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
