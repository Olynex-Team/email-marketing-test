"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { useToast } from "@repo/ui/hooks/use-toast";
import { triggerTestWebhook } from "../../../../lib/actions/webhooks";

export function WebhookTestDialog({
  webhookId,
  open,
  onOpenChange,
}: {
  webhookId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSendTest = async () => {
    setIsLoading(true);
    try {
      await triggerTestWebhook(webhookId);
      toast({
        title: "Test event dispatched",
        description: "A test event was successfully queued for delivery. It will appear in your delivery logs shortly.",
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Failed to dispatch test",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Test Event</DialogTitle>
          <DialogDescription>
            This will dispatch a synthetic <code className="bg-muted px-1 rounded">webhook.test</code> event to this endpoint using the standard delivery pipeline. 
            The delivery attempt will be recorded in your delivery logs.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSendTest} disabled={isLoading}>
            {isLoading ? "Dispatching..." : "Send Test Event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
