"use client";

import { useState } from "react";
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
import { useToast } from "@repo/ui/hooks/use-toast";
import { createWebhook } from "../../../../lib/actions/webhooks";
import { Loader2, AlertTriangle } from "lucide-react";
import type { WebhookEvent } from "@repo/validation";

const AVAILABLE_EVENTS = [
  { id: "transactional.email.sent", label: "Email Sent" },
  { id: "transactional.email.delivered", label: "Email Delivered" },
  { id: "transactional.email.bounced", label: "Email Bounced" },
  { id: "transactional.email.complained", label: "Email Complained" },
] as const;

export function CreateWebhookDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (webhook: any) => void;
}) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>([]);

  const toggleEvent = (eventId: WebhookEvent) => {
    setEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId],
    );
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      const response = await createWebhook({
        name,
        url,
        events,
        enabled: true,
      });
      toast({
        title: "Webhook created",
        description: "Your new webhook endpoint has been configured.",
      });
      onSuccess(response);
      onOpenChange(false);
      setName("");
      setUrl("");
      setEvents([]);
    } catch (error: any) {
      setErrorMsg(error.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Webhook</DialogTitle>
          <DialogDescription>
            Configure a new endpoint to receive real-time POST requests.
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
            <Input
              placeholder="Production Webhook"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Endpoint URL
            </label>
            <Input
              placeholder="https://api.example.com/webhooks"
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
              <p className="text-sm text-muted-foreground">
                Select which events should trigger this webhook.
              </p>
            </div>
            <div className="space-y-2">
              {AVAILABLE_EVENTS.map((item) => {
                const isSelected = events.includes(item.id as WebhookEvent);
                const eventId = `create-webhook-event-${item.id}`;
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
                      <span className="font-medium text-[15px]">{item.label}</span>
                      <span className="text-sm text-muted-foreground">
                        {item.id}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Webhook
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
