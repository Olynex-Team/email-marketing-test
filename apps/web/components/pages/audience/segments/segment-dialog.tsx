"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { toast } from "@repo/ui/hooks/use-toast";
import { Users, Eye, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import {
  createSegment,
  updateSegment,
  previewSegmentRules,
  getSegmentFilterOptions,
} from "../../../../lib/actions/segments";
import { RuleBuilder } from "./rule-builder";
import type {
  SegmentT,
  SegmentRules,
  FilterOptionsResponse,
  SegmentContact,
} from "../../../../types/segments";

interface SegmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  segment?: SegmentT | null;
}

const DEFAULT_RULES: SegmentRules = {
  matchType: "AND",
  conditions: [
    {
      field: "email",
      operator: "CONTAINS",
      value: "",
    },
  ],
};

export function SegmentDialog({
  open,
  onOpenChange,
  segment,
}: SegmentDialogProps) {
  const router = useRouter();
  const isEditing = !!segment;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState<SegmentRules>(DEFAULT_RULES);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse>({
    lists: [],
    tags: [],
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewTotal, setPreviewTotal] = useState<number | null>(null);
  const [previewContacts, setPreviewContacts] = useState<SegmentContact[]>([]);
  const [showPreviewList, setShowPreviewList] = useState(false);

  // Load filter options on open
  useEffect(() => {
    if (open) {
      getSegmentFilterOptions().then((res) => {
        if (res.success && res.data) {
          setFilterOptions(res.data);
        }
      });
    }
  }, [open]);

  // Reset or populate fields
  useEffect(() => {
    if (segment) {
      setName(segment.name);
      setDescription(segment.description || "");
      setRules(segment.rules || DEFAULT_RULES);
    } else {
      setName("");
      setDescription("");
      setRules(DEFAULT_RULES);
    }
    setPreviewTotal(null);
    setPreviewContacts([]);
    setShowPreviewList(false);
  }, [segment, open]);

  const handlePreview = async () => {
    setIsPreviewing(true);
    try {
      const res = await previewSegmentRules(rules, 1, 5);
      if (res.success && res.data) {
        setPreviewTotal(res.data.meta.total);
        setPreviewContacts(res.data.data);
        setShowPreviewList(true);
      } else {
        toast.error(res.error || "Failed to preview matching contacts");
      }
    } catch {
      toast.error("An unexpected error occurred while previewing");
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a segment name");
      return;
    }

    if (!rules.conditions || rules.conditions.length === 0) {
      toast.error("Please add at least one rule condition");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing && segment) {
        const res = await updateSegment(segment.id, {
          name: name.trim(),
          description: description.trim() || null,
          rules,
        });

        if (res.success) {
          toast.success("SegmentT updated successfully");
          onOpenChange(false);
          router.refresh();
        } else {
          toast.error(res.error || "Failed to update segment");
        }
      } else {
        const res = await createSegment({
          name: name.trim(),
          description: description.trim() || undefined,
          rules,
        });

        if (res.success) {
          toast.success("SegmentT created successfully");
          onOpenChange(false);
          router.refresh();
        } else {
          toast.error(res.error || "Failed to create segment");
        }
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Edit SegmentT" : "Create New SegmentT"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Modify the segmentation rules to update which contacts dynamically belong to this audience."
                : "Create a dynamic segment of contacts by defining attribute, list, and tag criteria."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-5 py-4">
            {/* SegmentT Name */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-name" className="text-base font-medium">
                SegmentT Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="segment-name"
                placeholder="e.g., Active VIP Customers, Newsletter Unsubscribers"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            {/* SegmentT Description */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-desc" className="text-base font-medium">
                Description{" "}
                <span className="text-sm text-muted-foreground font-normal">
                  (Optional)
                </span>
              </Label>
              <textarea
                id="segment-desc"
                placeholder="Briefly describe the purpose of this dynamic segment..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                maxLength={500}
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            {/* Rule Builder Section */}
            <div className="flex flex-col gap-2 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-semibold">
                    Segmentation Rules
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Define criteria to filter your audience contacts.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5 text-sm h-8"
                  onClick={handlePreview}
                  disabled={isPreviewing}
                >
                  {isPreviewing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>Preview Audience</span>
                </Button>
              </div>

              <RuleBuilder
                rules={rules}
                onChange={(newRules) => {
                  setRules(newRules);
                  setPreviewTotal(null);
                  setShowPreviewList(false);
                }}
                filterOptions={filterOptions}
              />
            </div>

            {/* Live Preview Panel */}
            {previewTotal !== null && (
              <div className="flex flex-col gap-2.5 p-3.5 bg-muted/40 rounded-lg border border-primary/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-base font-medium text-foreground">
                      Live Rule Evaluation
                    </span>
                  </div>
                  <Badge
                    variant="default"
                    className="text-sm font-semibold gap-1"
                  >
                    <Users className="h-3 w-3" />
                    <span>{previewTotal} contacts match</span>
                  </Badge>
                </div>

                {showPreviewList && previewContacts.length > 0 && (
                  <div className="mt-1 flex flex-col gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Sample Matching Contacts:
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {previewContacts.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center gap-1.5 text-sm bg-background border px-2 py-1 rounded-md"
                        >
                          <span className="font-medium text-foreground">
                            {c.email}
                          </span>
                          {(c.firstName || c.lastName) && (
                            <span className="text-muted-foreground text-[11px]">
                              (
                              {[c.firstName, c.lastName]
                                .filter(Boolean)
                                .join(" ")}
                              )
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {showPreviewList && previewContacts.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">
                    No contacts currently match these criteria.
                  </p>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? isEditing
                  ? "Saving Changes..."
                  : "Creating SegmentT..."
                : isEditing
                  ? "Save Changes"
                  : "Create SegmentT"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
