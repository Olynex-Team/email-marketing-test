"use client";

import { useState } from "react";
import { Plus, MoreHorizontal, Settings, Activity } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Badge } from "@repo/ui/components/badge";
import { format } from "date-fns";
import { useToast } from "@repo/ui/hooks/use-toast";
import Link from "next/link";
import {
  WebhookEndpoint,
  deleteWebhook,
} from "../../../../lib/actions/webhooks";
import { EmptyState } from "../../../ui/EmptyState";
import { CreateWebhookDialog } from "./create-webhook-dialog";
import { SecretRevealDialog } from "./secret-reveal-dialog";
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
import { EditWebhookDialog } from "./edit-webhook-dialog";

export function WebhooksClient({
  initialWebhooks,
}: {
  initialWebhooks: WebhookEndpoint[];
}) {
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>(initialWebhooks);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<WebhookEndpoint | null>(
    null,
  );
  const [deletingWebhook, setDeletingWebhook] =
    useState<WebhookEndpoint | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<{
    secret: string;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!deletingWebhook) return;
    setIsDeleting(true);
    try {
      await deleteWebhook(deletingWebhook.id);
      setWebhooks(webhooks.filter((w) => w.id !== deletingWebhook.id));
      toast({
        title: "Webhook deleted",
        description: "The webhook endpoint has been successfully removed.",
      });
    } catch (error: any) {
      toast({
        title: "Error deleting webhook",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeletingWebhook(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-card p-4 rounded-lg border shadow-sm">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Outbound Webhooks
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Configure endpoints to receive real-time HTTP POST requests when
            events occur.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Webhook
        </Button>
      </div>

      <div className="bg-card rounded-lg border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name & URL</TableHead>
              <TableHead>Events</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {webhooks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center">
                  <EmptyState
                    icon={Activity as any}
                    title="No Webhooks"
                    description="You haven't configured any outbound webhooks yet."
                  />
                  <div className="mt-4 flex justify-center">
                    <Button onClick={() => setIsCreateOpen(true)}>
                      Create Webhook
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              webhooks.map((webhook) => (
                <TableRow key={webhook.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {webhook.name}
                    </div>
                    <div
                      className="text-sm text-muted-foreground truncate max-w-[250px]"
                      title={webhook.url}
                    >
                      {webhook.url}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[250px]">
                      {webhook.events.slice(0, 2).map((event) => (
                        <Badge
                          key={event}
                          variant="secondary"
                          className="text-xs"
                        >
                          {event.replace("transactional.", "")}
                        </Badge>
                      ))}
                      {webhook.events.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{webhook.events.length - 2} more
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={webhook.enabled ? "default" : "secondary"}>
                      {webhook.enabled ? "Active" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {format(new Date(webhook.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem asChild>
                          <Link href={`/settings/webhooks/${webhook.id}`}>
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setEditingWebhook(webhook)}
                        >
                          Edit Webhook
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeletingWebhook(webhook)}
                          className="text-destructive focus:text-destructive"
                        >
                          Delete Webhook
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

      <CreateWebhookDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSuccess={(newWebhook) => {
          setWebhooks([newWebhook, ...webhooks]);
          setRevealedSecret({
            secret: newWebhook.secret,
            name: newWebhook.name,
          });
        }}
      />

      <EditWebhookDialog
        webhook={editingWebhook}
        onOpenChange={(open: boolean) => !open && setEditingWebhook(null)}
        onSuccess={(updatedWebhook: WebhookEndpoint, newSecret?: string) => {
          setWebhooks(
            webhooks.map((w) =>
              w.id === updatedWebhook.id ? updatedWebhook : w,
            ),
          );
          if (newSecret) {
            setRevealedSecret({ secret: newSecret, name: updatedWebhook.name });
          }
        }}
      />

      <SecretRevealDialog
        open={!!revealedSecret}
        onOpenChange={(open) => !open && setRevealedSecret(null)}
        secret={revealedSecret?.secret || ""}
        name={revealedSecret?.name || ""}
      />

      <AlertDialog
        open={!!deletingWebhook}
        onOpenChange={(open) => !open && setDeletingWebhook(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              webhook endpoint <strong>{deletingWebhook?.name}</strong> and
              remove its delivery history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e: React.MouseEvent) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Webhook"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
