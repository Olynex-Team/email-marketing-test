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
import { updateSenderIdentity } from "../../../../lib/actions/sender-identities";
import { getEmailProviders } from "../../../../lib/actions/email-providers";
import type { SenderIdentityT } from "../../../../types/sender-identities";
import type { EmailProviderT } from "../../../../types/email-providers";
import { Loader2, AlertCircle, Edit3 } from "lucide-react";

interface EditSenderDialogProps {
  sender: SenderIdentityT | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditSenderDialog({
  sender,
  open,
  onOpenChange,
  onSuccess,
}: EditSenderDialogProps) {
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<EmailProviderT[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [providerId, setProviderId] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    if (sender && open) {
      setError(null);
      setName(sender.name || "");
      setReplyTo(sender.replyTo || "");
      setProviderId(sender.providerId || "");
      setIsDefault(sender.isDefault || false);
      loadProviders();
    }
  }, [sender, open]);

  const loadProviders = async () => {
    const res = await getEmailProviders({
      page: 1,
      limit: 100,
      status: "ACTIVE",
    });
    if (res.success && res.data) {
      setProviders(res.data.items);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sender) return;

    if (!name.trim() || !providerId) {
      setError("Please provide a name and select an email provider.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await updateSenderIdentity(sender.id, {
      name: name.trim(),
      replyTo: replyTo.trim().toLowerCase() || null,
      providerId,
      isDefault,
    });

    setLoading(false);

    if (res.success) {
      onOpenChange(false);
      onSuccess();
    } else {
      setError(res.error || "Failed to update sender identity.");
    }
  };

  if (!sender) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Edit3 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                Edit Sender Identity
              </DialogTitle>
              <DialogDescription>
                Update display details and associated delivery provider.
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
            <Label htmlFor="edit-email">Email Address</Label>
            <Input
              id="edit-email"
              value={sender.email}
              disabled
              className="bg-muted text-muted-foreground cursor-not-allowed"
            />
            <p className="text-sm text-muted-foreground">
              To send from a different email address, please create a new
              identity.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Sender Display Name</Label>
            <Input
              id="edit-name"
              placeholder="e.g. Olynex Support"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-replyTo">Reply-To Address (Optional)</Label>
            <Input
              id="edit-replyTo"
              type="email"
              placeholder="e.g. replies@yourdomain.com"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-provider">Email Provider Transport</Label>
            <Select
              value={providerId || undefined}
              onValueChange={setProviderId}
              required
            >
              <SelectTrigger id="edit-provider">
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
          </div>

          {sender.status === "VERIFIED" && (
            <div className="pt-3 border-t border-border flex items-center gap-2">
              <Checkbox
                id="edit-sender-default"
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(checked === true)}
              />
              <Label
                htmlFor="edit-sender-default"
                className="text-sm font-medium cursor-pointer"
              >
                Set as default sender identity for this account
              </Label>
            </div>
          )}

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
