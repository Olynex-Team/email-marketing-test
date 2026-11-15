"use client";

import React, { useState } from "react";
import { Send, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";

interface TestEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  onSendTest: (email: string) => Promise<{
    success: boolean;
    error?: string;
    message?: string;
  }>;
}

export function TestEmailDialog({
  open,
  onOpenChange,
  title = "Send Test Email",
  description = "Deliver an instant rendered test copy with sample recipient data (Alex Taylor) to inspect inbox layout across clients.",
  onSendTest,
}: TestEmailDialogProps) {
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setFeedback({ type: "error", text: "Please enter a recipient email." });
      return;
    }

    setIsSending(true);
    setFeedback(null);
    try {
      const res = await onSendTest(trimmed);
      if (res.success) {
        setFeedback({
          type: "success",
          text: res.message || `Test email sent to ${trimmed}.`,
        });
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Unable to send test email.",
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Unexpected error sending test email." });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) setFeedback(null);
        onOpenChange(val);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="studio-test-email" className="text-sm font-medium">
              Recipient Email Address
            </Label>
            <Input
              id="studio-test-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="qa@yourdomain.com"
              disabled={isSending}
              className="h-9 text-sm"
            />
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                  : "bg-destructive/10 border-destructive/20 text-destructive"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button type="submit" size="sm" disabled={isSending} className="gap-1.5">
              {isSending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send Test
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
