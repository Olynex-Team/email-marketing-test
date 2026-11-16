"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { createSenderIdentity } from "../../../../lib/actions/sender-identities";
import { getEmailProviders } from "../../../../lib/actions/email-providers";
import type { EmailProviderT } from "../../../../types/email-providers";
import { Loader2, AlertCircle, UserCheck, ShieldCheck } from "lucide-react";

interface CreateSenderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CreateSenderDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateSenderDialogProps) {
  const [loading, setLoading] = useState(false);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [providers, setProviders] = useState<EmailProviderT[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [providerId, setProviderId] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setName("");
      setEmail("");
      setReplyTo("");
      setIsDefault(false);
      loadProviders();
    }
  }, [open]);

  const loadProviders = async () => {
    setLoadingProviders(true);
    const res = await getEmailProviders({
      page: 1,
      limit: 100,
      status: "ACTIVE",
    });
    if (res.success && res.data) {
      setProviders(res.data.items);
      // Pre-select default provider if available
      const defaultProv =
        res.data.items.find((p: EmailProviderT) => p.isDefault) ||
        res.data.items[0];
      if (defaultProv) {
        setProviderId(defaultProv.id);
      }
    }
    setLoadingProviders(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !providerId) {
      setError(
        "Please provide a name, email address, and select an email provider.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    const res = await createSenderIdentity({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      replyTo: replyTo.trim().toLowerCase() || undefined,
      providerId,
      isDefault,
    });

    setLoading(false);

    if (res.success) {
      onOpenChange(false);
      onSuccess();
    } else {
      setError(res.error || "Failed to create sender identity.");
    }
  };

  const selectedProvider = providers.find((p) => p.id === providerId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                New Sender Identity
              </DialogTitle>
              <DialogDescription>
                Configure a verified "From" name and email address for campaign
                delivery.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-base flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Sender Name</Label>
            <Input
              id="name"
              placeholder="e.g. Olynex Marketing"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <p className="text-sm text-muted-foreground">
              The display name recipients will see in their inbox.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">From Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. news@yourdomain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <p className="text-sm text-muted-foreground">
              Must be a valid address authorized on your email provider.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="replyTo">Reply-To Address (Optional)</Label>
            <Input
              id="replyTo"
              type="email"
              placeholder="e.g. support@yourdomain.com"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Direct inbox replies will route here instead of the From address.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="provider">Email Provider Transport</Label>
            {loadingProviders ? (
              <div className="flex items-center gap-2 p-2 border border-border rounded-md text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading active
                providers...
              </div>
            ) : providers.length === 0 ? (
              <div className="p-3 border rounded-md bg-warning-subtle border-warning/25 text-sm text-warning-text">
                No active email providers found. Please configure an email
                provider in Settings first.
              </div>
            ) : (
              <Select
                value={providerId || undefined}
                onValueChange={setProviderId}
                required
              >
                <SelectTrigger id="provider">
                  <SelectValue placeholder="Select an email provider" />
                </SelectTrigger>
                <SelectContent>
                  {providers.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.type === "AWS_SES" ? "AWS SES" : "SMTP"}
                      {p.isDefault ? " - Default" : ""})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {selectedProvider?.type === "AWS_SES" && (
              <div className="flex items-start gap-2 p-2.5 mt-1.5 rounded-md border border-info/25 bg-info-subtle text-xs text-info-text">
                <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>
                  AWS SES will automatically trigger an identity verification
                  email to this address upon creation.
                </span>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border">
            <div className="flex items-center gap-2">
              <Checkbox
                id="create-sender-default"
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(checked === true)}
              />
              <Label
                htmlFor="create-sender-default"
                className="text-sm font-medium cursor-pointer"
              >
                Set as default sender identity for this account
              </Label>
            </div>
            <p className="text-sm text-muted-foreground mt-1 ml-6">
              Automatically selected for new campaigns without an explicit
              sender.
            </p>
          </div>

          <DialogFooter className="pt-3">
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
              disabled={loading || loadingProviders || providers.length === 0}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Identity"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
