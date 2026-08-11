"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Megaphone } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@repo/ui/components/dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import { createCampaign, updateCampaign } from "../../../lib/actions/campaigns";
import type { Campaign } from "../../../app/(dashboard)/campaigns/types";

interface CampaignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: Campaign | null;
  onSuccess?: () => void;
}

export function CampaignDialog({
  open,
  onOpenChange,
  campaign = null,
  onSuccess,
}: CampaignDialogProps) {
  const router = useRouter();
  const isEditing = !!campaign;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (campaign) {
        setName(campaign.name);
        setDescription(campaign.description || "");
      } else {
        setName("");
        setDescription("");
      }
      setErrors({});
    }
  }, [open, campaign]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = "Campaign name is required.";
    } else if (name.trim().length > 150) {
      newErrors.name = "Campaign name must be less than 150 characters.";
    }

    if (description.trim().length > 500) {
      newErrors.description = "Description must be less than 500 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
      };

      const res = isEditing
        ? await updateCampaign(campaign.id, payload)
        : await createCampaign(payload);

      if (!res.success) {
        toast.error(
          res.error || `Failed to ${isEditing ? "update" : "create"} campaign.`,
        );
        return;
      }

      toast.success(
        isEditing
          ? `Campaign "${name}" updated successfully.`
          : `Campaign "${name}" created successfully.`,
      );
      onOpenChange(false);
      onSuccess?.();

      if (!isEditing && res.data?.id) {
        router.push(`/campaigns/${res.data.id}/wizard`);
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                {isEditing ? "Edit Campaign" : "Create Campaign"}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-0.5">
                {isEditing
                  ? "Update the campaign name and internal description."
                  : "Start a new email campaign. You can configure audience and content in the next steps."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="px-6 py-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="camp-name" className="text-sm font-medium">
                Campaign Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="camp-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                }}
                placeholder="e.g. Summer Promo Launch"
                className={`h-9 text-base ${errors.name ? "border-destructive" : ""}`}
                disabled={isSubmitting}
                autoFocus
              />
              {errors.name && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="camp-desc" className="text-sm font-medium">
                Internal Description{" "}
                <span className="text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <textarea
                id="camp-desc"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description)
                    setErrors((p) => ({ ...p, description: "" }));
                }}
                placeholder="Brief notes about the campaign goal or target audience..."
                rows={3}
                disabled={isSubmitting}
                className={`w-full resize-none rounded-md border bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  errors.description ? "border-destructive" : "border-input"
                }`}
              />
              {errors.description && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.description}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                {description.length}/500 characters
              </p>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t shrink-0 flex flex-row justify-end gap-2 bg-muted/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="min-w-[100px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  {isEditing ? "Saving..." : "Creating..."}
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Continue to Wizard"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
