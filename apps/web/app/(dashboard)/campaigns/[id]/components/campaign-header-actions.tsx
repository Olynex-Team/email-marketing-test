"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Edit2,
  Copy,
  Archive,
  Trash2,
  MoreHorizontal,
  Loader2,
  ArrowRight,
  Pause,
  Play,
  XCircle,
  RefreshCcw,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  deleteCampaign,
  duplicateCampaign,
  archiveCampaign,
  pauseCampaign,
  resumeCampaign,
  cancelCampaign,
  retryCampaign,
} from "../../../../../lib/actions/campaigns";
import { resendUnopenedCampaign } from "../../../../../lib/actions/campaigns";
import { CampaignDialog } from "../../../../../components/pages/campaigns/campaign-dialog";
import type { Campaign } from "../../types";

interface CampaignHeaderActionsProps {
  campaign: Campaign;
}

export function CampaignHeaderActions({
  campaign,
}: CampaignHeaderActionsProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isRetryOpen, setIsRetryOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const canPause =
    campaign.status === "SENDING" || campaign.status === "QUEUED";
  const canResume = campaign.status === "PAUSED";
  const canCancel =
    campaign.status === "SCHEDULED" || campaign.status === "QUEUED";
  const [isResendUnopenedOpen, setIsResendUnopenedOpen] = useState(false);

  const canResendUnopened = campaign.status === "COMPLETED";

  const handleResendUnopenedConfirm = async () => {
    setIsLoading(true);
    try {
      const res = await resendUnopenedCampaign(campaign.id);
      if (res.success) {
        const count = res.data?.queuedCount ?? res.data?.retriedCount;
        toast.success(
          res.data?.message ||
            (typeof count === "number"
              ? `Queued follow-up resend to ${count} unopened recipient(s).`
              : "Follow-up resend to unopened recipients initiated."),
        );
        setIsResendUnopenedOpen(false);
        if (res.data?.newCampaignId) {
          router.push(`/campaigns/${res.data.newCampaignId}`);
        } else {
          router.refresh();
        }
      } else {
        toast.error(
          res.error || "Failed to resend campaign to unopened recipients.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const canRetry =
    campaign.status === "COMPLETED" ||
    campaign.status === "FAILED" ||
    campaign.status === "SENDING";

  const handlePause = async () => {
    setIsLoading(true);
    try {
      const res = await pauseCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to pause campaign.");
        return;
      }
      toast.success("Campaign paused.");
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResume = async () => {
    setIsLoading(true);
    try {
      const res = await resumeCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to resume campaign.");
        return;
      }
      toast.success("Campaign resumed.");
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelConfirm = async () => {
    setIsLoading(true);
    try {
      const res = await cancelCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to cancel campaign.");
        return;
      }
      toast.success("Campaign cancelled.");
      setIsCancelOpen(false);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryConfirm = async () => {
    setIsLoading(true);
    try {
      const res = await retryCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to retry failed recipients.");
        return;
      }
      toast.success(res.data?.message || "Retrying failed recipients.");
      setIsRetryOpen(false);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicate = async () => {
    setIsLoading(true);
    try {
      const res = await duplicateCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to duplicate campaign.");
        return;
      }
      toast.success(`Campaign duplicated as draft.`);
      if (res.data?.id) {
        router.push(`/campaigns/${res.data.id}`);
      } else {
        router.refresh();
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleArchive = async () => {
    setIsLoading(true);
    try {
      const res = await archiveCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to archive campaign.");
        return;
      }
      toast.success(`Campaign archived.`);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setIsLoading(true);
    try {
      const res = await deleteCampaign(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete campaign.");
        return;
      }
      toast.success(`Campaign deleted.`);
      router.push("/campaigns");
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Pause Button */}
      {canPause && (
        <Button
          variant="outline"
          size="sm"
          onClick={handlePause}
          disabled={isLoading}
          className="h-9 text-sm text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
          ) : (
            <Pause className="h-3.5 w-3.5 mr-1.5" />
          )}
          Pause
        </Button>
      )}

      {/* Resume Button */}
      {canResume && (
        <Button
          size="sm"
          onClick={handleResume}
          disabled={isLoading}
          className="h-9 text-sm bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
          ) : (
            <Play className="h-3.5 w-3.5 mr-1.5" />
          )}
          Resume
        </Button>
      )}

      {/* Cancel Button */}
      {canCancel && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsCancelOpen(true)}
          disabled={isLoading}
          className="h-9 text-sm text-destructive border-destructive/30 hover:bg-destructive/10"
        >
          <XCircle className="h-3.5 w-3.5 mr-1.5" />
          Cancel Delivery
        </Button>
      )}

      {/* Primary Action: Open Wizard */}
      <Button asChild size="sm" className="h-9 shadow-xs text-sm">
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
        className="h-9 text-sm"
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
        <DropdownMenuContent align="end" className="w-48">
          {canResendUnopened && (
            <DropdownMenuItem
              onClick={() => setIsResendUnopenedOpen(true)}
              className="cursor-pointer"
            >
              <RefreshCcw className="h-3.5 w-3.5 mr-2" />
              Resend to Unopened
            </DropdownMenuItem>
          )}
          {canRetry && (
            <DropdownMenuItem
              onClick={() => setIsRetryOpen(true)}
              className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <RefreshCcw className="h-3.5 w-3.5 mr-2" />
              Retry Failed
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={handleDuplicate}
            className="cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
            Duplicate
          </DropdownMenuItem>
          {campaign.status !== "ARCHIVED" && (
            <DropdownMenuItem
              onClick={handleArchive}
              className="cursor-pointer"
            >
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

      {/* Cancel Confirmation Alert Dialog */}
      <AlertDialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Campaign Delivery</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel &quot;{campaign.name}&quot;? This
              will stop any scheduled sends or queued delivery jobs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Cancelling...
                </>
              ) : (
                "Cancel Campaign"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Resend to Unopened Confirmation Alert Dialog */}
      <AlertDialog
        open={isResendUnopenedOpen}
        onOpenChange={setIsResendUnopenedOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resend to Unopened Recipients</AlertDialogTitle>
            <AlertDialogDescription>
              This will create a follow-up send targeting recipients from &quot;
              {campaign.name}&quot; who received the email but have not opened it yet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResendUnopenedConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Resending...
                </>
              ) : (
                "Resend to Unopened"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Retry Confirmation Alert Dialog */}
      <AlertDialog open={isRetryOpen} onOpenChange={setIsRetryOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry Failed Recipients</AlertDialogTitle>
            <AlertDialogDescription>
              This will re-enqueue failed recipients who have not reached the
              maximum limit of 3 retry attempts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRetryConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Enqueuing Retries...
                </>
              ) : (
                "Retry Failed"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Campaign</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{campaign.name}&quot;? This
              will remove the campaign from your active list.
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
                "Delete Campaign"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
