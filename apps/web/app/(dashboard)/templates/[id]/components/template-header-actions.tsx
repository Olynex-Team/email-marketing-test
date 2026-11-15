"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Edit2,
  Copy,
  Trash2,
  Archive,
  CheckCircle2,
  FileEdit,
  MoreHorizontal,
  Sparkles,
  Send,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import { TestEmailDialog } from "../../../../../components/email-builder";
import { TemplateDialog } from "../../components/template-dialog";
import {
  deleteTemplate,
  duplicateTemplate,
  sendTemplateTestEmail,
  updateTemplate,
} from "../../../../../lib/actions/templates";
import type { Template } from "../../types";

interface TemplateHeaderActionsProps {
  template: Template;
}

export function TemplateHeaderActions({
  template,
}: TemplateHeaderActionsProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteTemplate(template.id);
      if (res.success) {
        toast.success(`Template "${template.name}" deleted.`);
        router.push("/templates");
      } else {
        toast.error(res.error || "Failed to delete template.");
      }
    } catch {
      toast.error("An error occurred while deleting the template.");
    } finally {
      setIsDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleArchiveConfirm = async () => {
    setIsArchiving(true);
    try {
      const res = await updateTemplate(template.id, { status: "ARCHIVED" });
      if (res.success) {
        toast.success(`Template "${template.name}" archived.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to archive template.");
      }
    } catch {
      toast.error("An error occurred while archiving the template.");
    } finally {
      setIsArchiving(false);
      setArchiveOpen(false);
    }
  };

  const handleDuplicate = async () => {
    setIsDuplicating(true);
    try {
      const res = await duplicateTemplate(template.id);
      if (res.success && res.data) {
        toast.success(`Created "${res.data.name}" as a copy.`);
        router.push(`/templates/${res.data.id}`);
      } else {
        toast.error(res.error || "Failed to duplicate template.");
      }
    } catch {
      toast.error("An error occurred while duplicating the template.");
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleStatusToggle = async () => {
    const newStatus = template.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    setIsStatusChanging(true);
    try {
      const res = await updateTemplate(template.id, { status: newStatus });
      if (res.success) {
        toast.success(`Template set to ${newStatus}.`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to update status.");
      }
    } catch {
      toast.error("An error occurred while updating status.");
    } finally {
      setIsStatusChanging(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          asChild
          size="sm"
          className="gap-1.5 text-sm bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href={`/templates/${template.id}/builder`}>
            <Sparkles className="h-3.5 w-3.5" />
            <span>Open Studio</span>
          </Link>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-sm"
          onClick={() => setTestOpen(true)}
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Send Test</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-sm"
          onClick={() => setEditOpen(true)}
        >
          <Edit2 className="h-3.5 w-3.5" />
          Edit Details
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 text-sm">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              asChild
              className="flex items-center gap-2 cursor-pointer"
            >
              <Link href={`/templates/${template.id}/builder`}>
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Visual Email Builder</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleDuplicate}
              disabled={isDuplicating}
              className="flex items-center gap-2 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{isDuplicating ? "Duplicating..." : "Duplicate"}</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={handleStatusToggle}
              disabled={isStatusChanging}
              className="flex items-center gap-2 cursor-pointer"
            >
              {template.status === "ACTIVE" ? (
                <>
                  <FileEdit className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Set as Draft</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Set as Active</span>
                </>
              )}
            </DropdownMenuItem>

            {template.status !== "ARCHIVED" && (
              <DropdownMenuItem
                onClick={() => setArchiveOpen(true)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Archive</span>
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => setDeleteOpen(true)}
              className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <TemplateDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        template={template}
        onSuccess={() => router.refresh()}
      />

      <TestEmailDialog
        open={testOpen}
        onOpenChange={setTestOpen}
        title={`Send Test: ${template.name}`}
        onSendTest={async (email) => {
          const res = await sendTemplateTestEmail(template.id, { email });
          if (res.success && res.data) {
            return {
              success: true,
              message: `Sent to ${res.data.recipient} from ${res.data.sender}.`,
            };
          }
          return { success: false, error: res.error };
        }}
      />

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive &ldquo;{template.name}&rdquo;?
              Archived templates cannot be used in campaigns. You can restore it
              later by setting the status back to Active.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveConfirm}
              disabled={isArchiving}
            >
              {isArchiving ? "Archiving..." : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{template.name}&rdquo;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
