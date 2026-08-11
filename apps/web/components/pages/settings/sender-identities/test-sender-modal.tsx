"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { testSenderIdentity } from "../../../../lib/actions/sender-identities";
import type { SenderIdentityT } from "../../../../types/sender-identities";
import { Loader2, CheckCircle2, AlertCircle, Send, Mail } from "lucide-react";

interface TestSenderModalProps {
  sender: SenderIdentityT | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TestSenderModal({
  sender,
  open,
  onOpenChange,
}: TestSenderModalProps) {
  const [recipientEmail, setRecipientEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  if (!sender) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;

    setLoading(true);
    setResult(null);

    const res = await testSenderIdentity(sender.id, {
      testEmail: recipientEmail.trim().toLowerCase(),
      subject: subject.trim() || undefined,
    });

    setLoading(false);

    if (res.success && res.data) {
      setResult({
        success: true,
        message:
          res.data.message || `Test email dispatched to ${recipientEmail}`,
      });
    } else {
      setResult({
        success: false,
        message: res.error || "Failed to dispatch test email.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                Test Sender Identity
              </DialogTitle>
              <DialogDescription>
                Send a real test email to verify sender header rendering in your
                inbox.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSend} className="space-y-4 py-2">
          <div className="p-3 border rounded-lg bg-muted/40 text-sm space-y-1">
            <div>
              <span className="font-semibold text-foreground">From: </span>
              <span className="text-muted-foreground">
                {sender.name} &lt;{sender.email}&gt;
              </span>
            </div>
            {sender.replyTo && (
              <div>
                <span className="font-semibold text-foreground">
                  Reply-To:{" "}
                </span>
                <span className="text-muted-foreground">{sender.replyTo}</span>
              </div>
            )}
            <div>
              <span className="font-semibold text-foreground">Provider: </span>
              <span className="text-muted-foreground">
                {sender.provider?.name} ({sender.provider?.type})
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="test-recipient">Recipient Email Address</Label>
            <Input
              id="test-recipient"
              type="email"
              placeholder="you@yourdomain.com"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="test-subject">Custom Subject (Optional)</Label>
            <Input
              id="test-subject"
              placeholder={`[TEST] Sender Identity test from ${sender.name}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          {result && (
            <div
              className={`p-3 rounded-lg border text-base flex items-start gap-2 ${
                result.success
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {result.success ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div>{result.message}</div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !recipientEmail.trim()}
              className="gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" /> Send Test Email
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
