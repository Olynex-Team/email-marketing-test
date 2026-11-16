"use client";

import { useState, useEffect } from "react";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Switch } from "@repo/ui/components/switch";
import { useToast } from "@repo/ui/hooks/use-toast";
import {
  updateWebhook,
  regenerateWebhookSecret,
  WebhookEndpoint,
} from "../../../../lib/actions/webhooks";
import { Loader2, RefreshCw, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@repo/ui/components/alert-dialog";
import type { WebhookEvent } from "@repo/validation";

const AVAILABLE_EVENTS = [
  { id: "transactional.email.sent", label: "Email Sent" },
  { id: "transactional.email.delivered", label: "Email Delivered" },
  { id: "transactional.email.bounced", label: "Email Bounced" },
  { id: "transactional.email.complained", label: "Email Complained" },
] as const;

export function EditWebhookDialog({
  webhook,
  onOpenChange,
  onSuccess,
}: {
  webhook: WebhookEndpoint | null;
  onOpenChange: (open: boolean) => void;
  onSuccess: (updated: WebhookEndpoint, newSecret?: string) => void;
}) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (webhook) {
      setName(webhook.name);
      setUrl(webhook.url);
      setEvents(webhook.events);
      setEnabled(webhook.enabled);
      setErrorMsg(null);
    }
  }, [webhook]);

  const toggleEvent = (eventId: WebhookEvent) => {
    setEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId],
    );
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhook) return;

    if (!name.trim()) {
      setErrorMsg("Name is required");
      return;
    }
    if (
      !url.trim() ||
      (!url.startsWith("http://") && !url.startsWith("https://"))
    ) {
      setErrorMsg("A valid HTTP/HTTPS URL is required");
      return;
    }
    if (events.length === 0) {
      setErrorMsg("At least one event must be selected");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const response = await updateWebhook(webhook.id, {
        name,
        url,
        events,
        enabled,
      });
      toast({
        title: "Webhook updated",
        description: "Your webhook endpoint has been successfully updated.",
      });
      onSuccess(response);
      onOpenChange(false);
    } catch (error: any) {
      setErrorMsg(error.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegenerateSecret = async () => {
    if (!webhook) return;
    setIsRegenerating(true);
    try {
      const response = await regenerateWebhookSecret(webhook.id);
      toast({
        title: "Secret regenerated",
        description: "Your webhook secret has been successfully regenerated.",
      });
      onSuccess(response, response.secret);
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error regenerating secret",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <Dialog open={!!webhook} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Webhook</DialogTitle>
          <DialogDescription>
            Update endpoint configuration or regenerate its signing secret.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-6 pt-2">
          {errorMsg && (
            <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Endpoint URL
            </label>
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Must be a valid HTTPS absolute URL.
            </p>
          </div>

          <div className="space-y-3">
            <div className="mb-2">
              <Label className="text-sm font-medium text-foreground">
                Events to Send
              </Label>
            </div>
            <div className="space-y-2">
              {AVAILABLE_EVENTS.map((item) => {
                const isSelected = events.includes(item.id as WebhookEvent);
                const eventId = `edit-webhook-event-${item.id}`;
                return (
                  <label
                    key={item.id}
                    htmlFor={eventId}
                    className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                      isSelected
                        ? "border-primary/50 bg-primary/5 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <Checkbox
                      id={eventId}
                      checked={isSelected}
                      onCheckedChange={() => toggleEvent(item.id as WebhookEvent)}
                    />
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{item.label}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-row items-center justify-between rounded-lg border border-border bg-card p-3">
            <div className="space-y-0.5">
              <Label
                htmlFor="edit-webhook-enabled"
                className="text-[15px] font-medium cursor-pointer"
              >
                Enabled
              </Label>
              <div className="text-sm text-muted-foreground">
                Receive events at this endpoint
              </div>
            </div>
            <Switch
              id="edit-webhook-enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>

          <div className="pt-2 pb-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  type="button"
                  className="w-full text-destructive-text hover:bg-destructive-subtle"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Regenerate Secret
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Regenerate Webhook Secret?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This will immediately revoke the current signing secret. Any
                    signature verification using the old secret will fail. You
                    will be shown the new secret only once.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isRegenerating}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={(e) => {
                      e.preventDefault();
                      handleRegenerateSecret();
                    }}
                    disabled={isRegenerating}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {isRegenerating ? "Regenerating..." : "Regenerate Secret"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
