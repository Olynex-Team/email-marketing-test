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
import { Badge } from "@repo/ui/components/badge";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Send,
  Radio,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { testEmailProvider } from "../../../../lib/actions/email-providers";
import type {
  EmailProviderT,
  TestConnectionResultT,
} from "../../../../types/email-providers";

interface TestConnectionModalProps {
  provider: EmailProviderT | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TestConnectionModal({
  provider,
  open,
  onOpenChange,
  onSuccess,
}: TestConnectionModalProps) {
  const [recipientEmail, setRecipientEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TestConnectionResultT | null>(null);

  if (!provider) return null;

  const handleTest = async (sendTestEmail = false) => {
    setIsLoading(true);
    setResult(null);

    const res = await testEmailProvider(
      provider.id,
      sendTestEmail && recipientEmail ? { recipientEmail } : undefined,
    );

    setIsLoading(false);

    if (res.success && res.data) {
      setResult(res.data);
      if (res.data.success && onSuccess) {
        onSuccess();
      }
    } else {
      setResult({
        success: false,
        message: "Connection test failed",
        error: res.error || "Unknown error occurred during test",
      });
    }
  };

  const handleClose = () => {
    setResult(null);
    setRecipientEmail("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-primary animate-pulse" />
            <DialogTitle>Test Email Provider</DialogTitle>
          </div>
          <DialogDescription>
            Verify connectivity, handshake, and authentication with{" "}
            <strong className="text-foreground">{provider.name}</strong> (
            {provider.type === "AWS_SES" ? "AWS SES" : "SMTP"}).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Result Card */}
          {result && (
            <div
              className={`rounded-lg border p-4 transition-all ${
                result.success
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-200"
              }`}
            >
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
                )}
                <div className="space-y-1 text-base">
                  <div className="font-semibold flex items-center gap-2">
                    {result.message}
                    {result.latencyMs !== undefined && (
                      <Badge
                        variant="secondary"
                        className="text-sm font-mono flex items-center gap-1"
                      >
                        <Clock className="h-3 w-3" />
                        {result.latencyMs}ms
                      </Badge>
                    )}
                  </div>
                  {result.error && (
                    <p className="text-sm font-mono break-all text-rose-700 dark:text-rose-300">
                      {result.error}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Optional Test Email Input */}
          <div className="space-y-2 rounded-lg border bg-muted/40 p-4">
            <Label htmlFor="testEmail" className="text-sm font-semibold">
              Optional: Send Test Email
            </Label>
            <div className="flex gap-2">
              <Input
                id="testEmail"
                type="email"
                placeholder="your.email@example.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="text-base"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isLoading || !recipientEmail}
                onClick={() => handleTest(true)}
                className="shrink-0 gap-1.5"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Sends an actual test verification email through this transport.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Close
          </Button>
          <Button
            onClick={() => handleTest(false)}
            disabled={isLoading}
            className="gap-2"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLoading ? "Testing Connection..." : "Test Connection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
