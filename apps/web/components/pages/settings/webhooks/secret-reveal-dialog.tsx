"use client";

import { Check, Copy, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { Button } from "@repo/ui/components/button";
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

export function SecretRevealDialog({
  open,
  onOpenChange,
  secret,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  secret: string;
  name: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Webhook Secret Revealed</DialogTitle>
          <DialogDescription>
            The signing secret for <strong>{name}</strong> is below.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center space-x-2 bg-destructive/10 text-destructive p-3 rounded-md mt-2 mb-4 text-sm font-medium border border-destructive/20">
          <AlertTriangle className="h-5 w-5 flex-shrink-0" />
          <p>
            Please copy this secret now. For your security, it will never be
            shown again.
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="secret" className="sr-only">
            Secret
          </Label>
          <div className="flex w-full items-center space-x-2">
            <Input
              id="secret"
              value={secret}
              readOnly
              className="font-mono bg-muted/50"
            />
            <Button
              type="button"
              size="icon"
              className="px-3"
              onClick={handleCopy}
              title="Copy to clipboard"
            >
              <span className="sr-only">Copy</span>
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        <DialogFooter className="sm:justify-end mt-4">
          <Button type="button" onClick={() => onOpenChange(false)}>
            I have saved it securely
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
